'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Verification extends Model {
    static associate(models) {
      Verification.belongsTo(models.User, { foreignKey: 'userId' });
    }
  }
  Verification.init(
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      mode: {
        type: DataTypes.ENUM('upload', 'live', 'car'),
        allowNull: false,
      },
      payload: { type: DataTypes.JSON, allowNull: false },
    },
    {
      sequelize,
      modelName: 'Verification',
      tableName: 'verifications',
      underscored: true,
      timestamps: true, // Enable timestamps
      updatedAt: false, // Disable updated_at (only use created_at)
    }
  );
  return Verification;
};

