// In-memory session storage (use Redis in production)
const sessions = new Map();

/**
 * Initialize a new live check session
 * @param {string} sessionId - Unique session ID
 * @param {number} userId - User ID
 * @returns {object} Session object
 */
function createSession(sessionId, userId) {
  const session = {
    id: sessionId,
    userId,
    frames: [],
    analysisResults: [],
    currentStep: 0,
    status: 'active', // active, analyzing, complete
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  
  sessions.set(sessionId, session);
  console.log(`[liveCheck] Created session: ${sessionId}`);
  return session;
}

/**
 * Get session by ID
 * @param {string} sessionId - Session ID
 * @returns {object|null} Session object or null
 */
function getSession(sessionId) {
  return sessions.get(sessionId) || null;
}

/**
 * Add frame to session
 * @param {string} sessionId - Session ID
 * @param {string} frameUrl - Cloudinary URL of the frame
 * @param {object} analysis - AI analysis result
 * @returns {object} Updated session
 */
function addFrame(sessionId, frameUrl, analysis) {
  const session = getSession(sessionId);
  if (!session) {
    throw new Error('Session not found');
  }
  
  session.frames.push(frameUrl);
  session.analysisResults.push(analysis);
  session.currentStep = session.frames.length;
  session.updatedAt = new Date();
  
  sessions.set(sessionId, session);
  return session;
}

/**
 * Check if session has enough data for final verdict
 * @param {string} sessionId - Session ID
 * @returns {boolean} True if ready for final verdict
 */
function isReadyForVerdict(sessionId) {
  const session = getSession(sessionId);
  if (!session) return false;
  
  // Need at least 3 frames for a good analysis
  return session.frames.length >= 3;
}

/**
 * Generate guidance based on current analysis
 * @param {object} analysis - Current frame analysis
 * @param {number} frameNumber - Current frame number
 * @returns {string[]} Array of guidance instructions
 */
function generateGuidance(analysis, frameNumber) {
  const instructions = [];
  
  if (frameNumber === 1) {
    instructions.push('Good start! Now let\'s check more details.');
    instructions.push('Please tilt the product 45° to show the side view.');
  } else if (frameNumber === 2) {
    instructions.push('Great! Now zoom in on the logo area.');
    instructions.push('Make sure the logo is clearly visible.');
  } else if (frameNumber === 3) {
    instructions.push('Excellent! Now check the packaging or labels.');
    instructions.push('Capture any serial numbers or authenticity stickers.');
  } else {
    instructions.push('Good coverage! Analyzing all frames...');
    instructions.push('We have enough data for a final verdict.');
  }
  
  // Add specific guidance based on analysis
  if (analysis.redFlags && analysis.redFlags.length > 0) {
    instructions.push(`⚠️ Found ${analysis.redFlags.length} potential issue(s) - checking more angles...`);
  }
  
  if (analysis.confidence < 0.7) {
    instructions.push('Confidence is moderate - capturing more angles will help.');
  }
  
  return instructions;
}

/**
 * Generate final verdict from all frames
 * @param {string} sessionId - Session ID
 * @returns {object} Final analysis result
 */
function generateFinalVerdict(sessionId) {
  const session = getSession(sessionId);
  if (!session) {
    throw new Error('Session not found');
  }
  
  const results = session.analysisResults;
  
  // Aggregate results
  const avgConfidence = results.reduce((sum, r) => sum + (r.confidence || 0.75), 0) / results.length;
  const allRedFlags = results.flatMap(r => r.redFlags || []);
  const uniqueRedFlags = [...new Set(allRedFlags)];
  
  // Determine verdict (majority vote)
  const verdicts = results.map(r => r.verdict || 'original');
  const originalCount = verdicts.filter(v => v === 'original').length;
  const finalVerdict = originalCount > verdicts.length / 2 ? 'original' : 'fake';
  
  // Determine worthIt
  const worthItScores = results.map(r => r.worthIt !== false ? 1 : 0);
  const worthItScore = worthItScores.reduce((sum, s) => sum + s, 0) / worthItScores.length;
  const finalWorthIt = worthItScore > 0.6;
  
  // Combine summaries
  const summary = `Based on ${results.length} frame(s) analysis: ${results[0]?.summary || 'Analysis complete.'}`;
  
  return {
    verdict: finalVerdict,
    confidence: avgConfidence,
    worthIt: finalWorthIt,
    redFlags: uniqueRedFlags,
    priceRange: results[0]?.priceRange || null,
    alternatives: results[0]?.alternatives || [],
    summary: summary,
    frameCount: results.length,
  };
}

/**
 * Complete session and mark as done
 * @param {string} sessionId - Session ID
 */
function completeSession(sessionId) {
  const session = getSession(sessionId);
  if (session) {
    session.status = 'complete';
    session.updatedAt = new Date();
    sessions.set(sessionId, session);
  }
}

/**
 * Clean up old sessions (older than 1 hour)
 */
function cleanupOldSessions() {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  for (const [sessionId, session] of sessions.entries()) {
    if (session.createdAt < oneHourAgo) {
      sessions.delete(sessionId);
      console.log(`[liveCheck] Cleaned up old session: ${sessionId}`);
    }
  }
}

// Clean up old sessions every 30 minutes
setInterval(cleanupOldSessions, 30 * 60 * 1000);

module.exports = {
  createSession,
  getSession,
  addFrame,
  isReadyForVerdict,
  generateGuidance,
  generateFinalVerdict,
  completeSession,
};

