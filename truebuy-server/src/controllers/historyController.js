const { Verification } = require('../../models');

exports.listHistory = async (req, res) => {
  try {
    const items = await Verification.findAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']],
      limit: 50,
    });
    res.json({
      items: items.map((item) => ({
        id: item.id,
        mode: item.mode,
        payload: item.payload,
        createdAt: item.createdAt,
      })),
    });
  } catch (error) {
    console.error('[listHistory]', error);
    res.status(500).json({ message: 'Failed to load history', error: error.message });
  }
};

exports.deleteHistory = async (req, res) => {
  const { id } = req.params;
  try {
    const deleted = await Verification.destroy({ where: { id, userId: req.user.id } });
    if (!deleted) {
      return res.status(404).json({ message: 'History entry not found' });
    }
    res.json({ message: 'History entry deleted' });
  } catch (error) {
    console.error('[deleteHistory]', error);
    res.status(500).json({ message: 'Failed to delete history', error: error.message });
  }
};

exports.saveHistory = async (req, res) => {
  const { mode, payload } = req.body;
  if (!mode || !payload) {
    return res.status(400).json({ message: 'Mode and payload are required' });
  }

  try {
    await Verification.create({
      userId: req.user.id,
      mode,
      payload,
    });
    res.status(201).json({ message: 'History saved' });
  } catch (error) {
    console.error('[saveHistory]', error);
    res.status(500).json({ message: 'Failed to save history', error: error.message });
  }
};

