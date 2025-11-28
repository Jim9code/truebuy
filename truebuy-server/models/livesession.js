'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class LiveSession extends Model {
    static associate(models) {
      LiveSession.belongsTo(models.User, { foreignKey: 'userId' });
    }
  }
  LiveSession.init(
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      sessionId: { type: DataTypes.STRING, allowNull: false, field: 'session_id' },
      status: {
        type: DataTypes.ENUM('active', 'completed', 'expired'),
        defaultValue: 'active',
      },
      lastFrameAt: { type: DataTypes.DATE, field: 'last_frame_at' },
      resultJson: { type: DataTypes.JSON, field: 'result_json' },
    },
    {
      sequelize,
      modelName: 'LiveSession',
      tableName: 'live_sessions',
      underscored: true,
    }
  );
  return LiveSession;
};

