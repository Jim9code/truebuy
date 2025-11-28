const { analyzeCarInspection } = require('./openaiService');

async function runCarInspection(form, images = []) {
  const analysis = await analyzeCarInspection({ form, images });
  return {
    ...analysis,
    recommendations: [
      'Test drive on highway and city roads.',
      'Check diagnostic codes with OBD scanner.',
      'Verify insurance / accident history.',
    ],
  };
}

module.exports = {
  runCarInspection,
};

