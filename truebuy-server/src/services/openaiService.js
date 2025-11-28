const { GoogleGenerativeAI } = require('@google/generative-ai');
const https = require('https');
const config = require('../config/env');

const genAI = config.geminiApiKey
  ? new GoogleGenerativeAI(config.geminiApiKey)
  : null;

// Function to list available models via REST API (professional approach)
async function listAvailableModels() {
  if (!config.geminiApiKey) {
    return [];
  }

  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models?key=${config.geminiApiKey}`,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          if (res.statusCode !== 200) {
            reject(new Error(`API returned status ${res.statusCode}: ${data}`));
            return;
          }
          const response = JSON.parse(data);
          resolve(response.models || []);
        } catch (e) {
          reject(new Error('Failed to parse models response: ' + e.message));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.end();
  });
}

async function analyzeImages(images = [], context = {}) {
  // If no API key, return mock data
  if (!genAI) {
    console.warn('[gemini] No API key configured, using mock data');
    return {
      id: Date.now().toString(),
      verdict: 'original',
      confidence: 0.82,
      worthIt: true,
      redFlags: [],
      summary: 'Mock analysis – Gemini API key not configured.',
      context,
    };
  }

  try {
    // Get model name from config or discover available models
    let modelName = config.geminiModel || null;
    let availableModels = [];

    // Try to list available models via REST API
    try {
      console.log('[gemini] Fetching available models from API...');
      availableModels = await listAvailableModels();
      
      if (availableModels.length > 0) {
        console.log('[gemini] Available models:');
        availableModels.forEach(model => {
          const methods = model.supportedGenerationMethods || [];
          console.log(`  - ${model.name} (methods: ${methods.join(', ') || 'N/A'})`);
        });
        
        // Find models that support generateContent
        // Prefer Flash models (cheaper, better free tier) over Pro/Preview models
        const workingModels = availableModels.filter(
          m => m.supportedGenerationMethods?.includes('generateContent')
        );
        
        if (workingModels.length > 0) {
          // Sort: prefer flash models, then stable models, avoid preview/exp
          const sortedModels = workingModels.sort((a, b) => {
            const aName = a.name.toLowerCase();
            const bName = b.name.toLowerCase();
            
            // Prefer flash over pro
            const aIsFlash = aName.includes('flash');
            const bIsFlash = bName.includes('flash');
            if (aIsFlash && !bIsFlash) return -1;
            if (!aIsFlash && bIsFlash) return 1;
            
            // Prefer stable over preview/exp
            const aIsPreview = aName.includes('preview') || aName.includes('exp');
            const bIsPreview = bName.includes('preview') || bName.includes('exp');
            if (!aIsPreview && bIsPreview) return -1;
            if (aIsPreview && !bIsPreview) return 1;
            
            // Prefer latest/stable versions
            if (aName.includes('latest')) return -1;
            if (bName.includes('latest')) return 1;
            
            return 0;
          });
          
          const workingModel = sortedModels[0];
          // Extract model name (remove 'models/' prefix if present)
          modelName = workingModel.name.replace('models/', '');
          console.log(`[gemini] Selected model from API: ${modelName} (preferred for free tier)`);
        }
      }
    } catch (listError) {
      console.warn('[gemini] Could not list models via API:', listError.message);
      console.log('[gemini] Will try common model names as fallback');
    }

    // If no model found from API, try common model names
    if (!modelName) {
      const fallbackModels = [
        'gemini-pro',
        'gemini-1.5-flash',
        'gemini-1.5-pro',
        'gemini-pro-vision',
      ];

      for (const fallbackName of fallbackModels) {
        try {
          // Try to instantiate the model (this will fail if model doesn't exist)
          const testModel = genAI.getGenerativeModel({ model: fallbackName });
          modelName = fallbackName;
          console.log(`[gemini] Using fallback model: ${modelName}`);
          break;
        } catch (err) {
          // Continue to next model
          continue;
        }
      }
    }

    if (!modelName) {
      throw new Error('No available Gemini model found. Please check your API key and model access.');
    }

    // Get the Gemini model with the selected name
    const model = genAI.getGenerativeModel({ model: modelName });
    console.log(`[gemini] Initialized model: ${modelName}`);

    // Prepare images for Gemini (needs base64 without data URL prefix)
    const imageParts = images.map((image) => {
      // Extract base64 data (remove data URL prefix if present)
      const base64Data = image.startsWith('data:')
        ? image.split(',')[1]
        : image.replace(/^data:image\/\w+;base64,/, '');
      
      return {
        inlineData: {
          data: base64Data,
          mimeType: 'image/jpeg',
        },
      };
    });

    // Create the prompt for product verification
    const prompt = `Analyze these product images and determine if they are authentic/original or fake/counterfeit. 
    
Provide a detailed analysis including:
1. Authenticity verdict (original or fake)
2. Confidence level (0-1)
3. Whether it's worth buying (true/false)
4. List of red flags or concerns (array of strings)
5. Expected price range in Nigerian Naira (if applicable)
6. Recommended alternatives (if fake or low quality)
7. A summary of your findings

Context: ${JSON.stringify(context)}

Respond ONLY in valid JSON format with this exact structure (no markdown, no code blocks):
{
  "verdict": "original" or "fake",
  "confidence": 0.0-1.0,
  "worthIt": true/false,
  "redFlags": ["flag1", "flag2"],
  "priceRange": "₦X,XXX - ₦X,XXX" or null,
  "alternatives": ["alternative1", "alternative2"] or [],
  "summary": "Detailed summary of findings"
}`;

    console.log('[gemini] Sending', images.length, 'image(s) to Gemini for analysis...');
    
    // Call Gemini with images and prompt
    const geminiResult = await model.generateContent([prompt, ...imageParts]);
    const response = await geminiResult.response;
    const content = response.text();
    let analysis;
    
    try {
      // Try to parse as JSON (if model returns JSON)
      // Extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/) || content.match(/```\s*([\s\S]*?)\s*```/);
      const jsonString = jsonMatch ? jsonMatch[1] : content;
      analysis = JSON.parse(jsonString);
    } catch (e) {
      // If not JSON, extract information from text
      console.warn('[gemini] Response not in JSON format, extracting from text');
      analysis = {
        verdict: content.toLowerCase().includes('fake') || content.toLowerCase().includes('counterfeit') ? 'fake' : 'original',
        confidence: extractConfidence(content),
        worthIt: !content.toLowerCase().includes('fake') && !content.toLowerCase().includes('not worth'),
        redFlags: extractRedFlags(content),
        summary: content,
      };
    }

    const result = {
      id: Date.now().toString(),
      verdict: analysis.verdict || 'original',
      confidence: analysis.confidence || 0.75,
      // Smart worthIt logic: consider verdict + confidence
      // If AI provides worthIt, use it (it has more context like price, quality, etc.)
      // Otherwise, calculate: original + high confidence (>60%) = worth it
      worthIt: analysis.worthIt !== undefined 
        ? analysis.worthIt 
        : (analysis.verdict === 'original' && (analysis.confidence || 0.75) > 0.6),
      redFlags: analysis.redFlags || [],
      priceRange: analysis.priceRange || null,
      alternatives: analysis.alternatives || [],
      summary: analysis.summary || 'Analysis completed.',
      originalProbability: Math.round((analysis.confidence || 0.75) * 100),
      fakeProbability: Math.round((1 - (analysis.confidence || 0.75)) * 100),
      context,
    };

    console.log('[gemini] Analysis complete:', result.verdict, result.confidence);
    return result;
  } catch (error) {
    console.error('[gemini] Error calling Gemini API:', error.message);
    
    // Handle quota/rate limit errors with better messaging
    if (error.status === 429 || error.message.includes('quota') || error.message.includes('exceeded') || error.message.includes('rate limit')) {
      const retryAfter = error.message.match(/retry in ([\d.]+)s/i);
      const retryInfo = retryAfter ? ` Please retry after ${Math.ceil(parseFloat(retryAfter[1]))} seconds.` : '';
      
      return {
        id: Date.now().toString(),
        verdict: 'original',
        confidence: 0.5,
        worthIt: true,
        redFlags: ['Gemini API quota/rate limit exceeded.'],
        summary: `Unable to complete AI analysis due to API quota/rate limit.${retryInfo} Check your usage at https://ai.dev/usage?tab=rate-limit or wait before trying again.`,
        originalProbability: 50,
        fakeProbability: 50,
        context,
      };
    }
    
    // Return fallback response on other errors
    return {
      id: Date.now().toString(),
      verdict: 'original',
      confidence: 0.5,
      worthIt: true,
      redFlags: ['Unable to complete AI analysis'],
      summary: `Analysis error: ${error.message}. Please try again.`,
      originalProbability: 50,
      fakeProbability: 50,
      context,
    };
  }
}

function extractConfidence(text) {
  // Try to find confidence percentage or decimal
  const percentMatch = text.match(/(\d+)%/);
  if (percentMatch) {
    return parseFloat(percentMatch[1]) / 100;
  }
  const decimalMatch = text.match(/confidence[:\s]+([0-9.]+)/i);
  if (decimalMatch) {
    return parseFloat(decimalMatch[1]);
  }
  return 0.75; // Default
}

function extractRedFlags(text) {
  const flags = [];
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('fake') || lowerText.includes('counterfeit')) {
    flags.push('Product may be counterfeit');
  }
  if (lowerText.includes('poor quality') || lowerText.includes('low quality')) {
    flags.push('Quality concerns detected');
  }
  if (lowerText.includes('logo') && (lowerText.includes('mismatch') || lowerText.includes('incorrect'))) {
    flags.push('Logo inconsistencies found');
  }
  if (lowerText.includes('packaging') && (lowerText.includes('mismatch') || lowerText.includes('suspicious'))) {
    flags.push('Packaging concerns');
  }
  
  return flags;
}

async function analyzeCarInspection(payload) {
  // Similar implementation for car inspection
  if (!genAI) {
    return {
      verdict: 'needs manual review',
      confidence: 0.65,
      notes: ['Mock analysis – Gemini API key not configured.'],
      payload,
    };
  }

  // TODO: Implement car-specific analysis with images
  // For now, return basic analysis
  return {
    verdict: 'needs manual review',
    confidence: 0.65,
    notes: [
      'Ensure VIN matches paperwork.',
      'Inspect undercarriage for rust.',
      'Check service history for mileage consistency.',
    ],
    payload,
  };
}

module.exports = {
  analyzeImages,
  analyzeCarInspection,
};

