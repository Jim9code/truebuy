const { analyzeImages } = require('../services/openaiService');
const { runCarInspection } = require('../services/carInspectionService');
const { uploadImages } = require('../services/cloudinaryService');
const liveCheckService = require('../services/liveCheckService');
const { Verification, CarInspection } = require('../../models');

exports.uploadCheck = async (req, res) => {
  const { images = [], notes } = req.body;
  if (!Array.isArray(images) || !images.length) {
    return res.status(400).json({ message: 'Please provide at least one image (base64 or URL)' });
  }

  try {
    // Upload images to Cloudinary first
    console.log('[uploadCheck] Uploading', images.length, 'image(s) to Cloudinary...');
    const imageUrls = await uploadImages(images, 'truebuy/products');
    
    // Analyze images (still use base64 for AI analysis)
    const result = await analyzeImages(images, { mode: 'upload', notes });
    
    // Add Cloudinary URLs to result
    result.imageUrls = imageUrls;
    
    await persistHistory(req.user, 'upload', result);
    res.json(result);
  } catch (error) {
    console.error('[uploadCheck]', error);
    res.status(500).json({ message: 'Image verification failed', error: error.message });
  }
};

exports.liveFrame = async (req, res) => {
  const { frame, sessionId } = req.body;
  if (!frame) {
    return res.status(400).json({ message: 'Frame data is required' });
  }

  if (!sessionId) {
    return res.status(400).json({ message: 'Session ID is required' });
  }

  try {
    // Get or create session
    let session = liveCheckService.getSession(sessionId);
    if (!session) {
      session = liveCheckService.createSession(sessionId, req.user.id);
    }

    // Upload frame to Cloudinary
    console.log(`[liveFrame] Processing frame ${session.frames.length + 1} for session ${sessionId}`);
    const imageUrl = await uploadImages([frame], 'truebuy/live');
    
    // Analyze frame with AI (Gemini)
    const analysis = await analyzeImages([frame], { 
      mode: 'live', 
      sessionId,
      frameNumber: session.frames.length + 1,
    });
    
    // Add frame to session
    liveCheckService.addFrame(sessionId, imageUrl[0], analysis);
    
    // Generate guidance for next steps
    const guidance = liveCheckService.generateGuidance(analysis, session.frames.length);
    
    // Check if ready for final verdict
    const readyForVerdict = liveCheckService.isReadyForVerdict(sessionId);
    
    let finalResult = null;
    if (readyForVerdict) {
      // Generate final verdict from all frames
      finalResult = liveCheckService.generateFinalVerdict(sessionId);
      finalResult.imageUrls = session.frames; // Include all frame URLs
      finalResult.id = Date.now().toString();
      
      // Save to history
      await persistHistory(req.user, 'live', finalResult);
      
      // Complete session
      liveCheckService.completeSession(sessionId);
    }
    
    res.json({
      ...analysis,
      imageUrls: imageUrl,
      sessionId: sessionId,
      frameNumber: session.frames.length,
      totalFrames: session.frames.length,
      guidance: guidance,
      readyForVerdict: readyForVerdict,
      finalResult: finalResult, // Only present when readyForVerdict is true
    });
  } catch (error) {
    console.error('[liveFrame]', error);
    res.status(500).json({ message: 'Live check failed', error: error.message });
  }
};

exports.carInspection = async (req, res) => {
  const { form = {}, images = [] } = req.body;
  if (!form.ownerName || !form.carMake || !form.carModel || !form.carYear) {
    return res.status(400).json({ message: 'Car form is incomplete' });
  }

  try {
    // Upload images to Cloudinary
    const imageUrls = await uploadImages(images, 'truebuy/cars');
    
    if (req.user) {
      await CarInspection.create({
        userId: req.user.id,
        ownerName: form.ownerName,
        carMake: form.carMake,
        carModel: form.carModel,
        carYear: form.carYear,
        vin: form.vin,
        mileage: form.mileage,
        conditionNotes: form.conditionNotes,
        imagesJson: imageUrls, // Store Cloudinary URLs instead of base64
      });
    }

    const result = await runCarInspection(form, images);
    
    // Add Cloudinary URLs to result
    result.imageUrls = imageUrls;
    
    await persistHistory(req.user, 'car', result);
    res.json(result);
  } catch (error) {
    console.error('[carInspection]', error);
    res.status(500).json({ message: 'Car inspection failed', error: error.message });
  }
};

exports.getLiveSession = async (req, res) => {
  const { sessionId } = req.query;
  
  if (!sessionId) {
    return res.status(400).json({ message: 'Session ID is required' });
  }
  
  try {
    const session = liveCheckService.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    const readyForVerdict = liveCheckService.isReadyForVerdict(sessionId);
    let finalResult = null;
    
    if (readyForVerdict) {
      finalResult = liveCheckService.generateFinalVerdict(sessionId);
      finalResult.imageUrls = session.frames;
    }
    
    res.json({
      sessionId: session.id,
      frameCount: session.frames.length,
      status: session.status,
      readyForVerdict: readyForVerdict,
      finalResult: finalResult,
    });
  } catch (error) {
    console.error('[getLiveSession]', error);
    res.status(500).json({ message: 'Failed to get session', error: error.message });
  }
};

async function persistHistory(user, mode, payload) {
  if (!user) return;
  try {
    await Verification.create({
      userId: user.id,
      mode,
      payload,
    });
  } catch (error) {
    console.warn('[history] Failed to persist verification', error.message);
  }
}

