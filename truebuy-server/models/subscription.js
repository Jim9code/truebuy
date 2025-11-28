'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Subscription extends Model {
    static associate(models) {
      Subscription.belongsTo(models.User, { foreignKey: 'userId' });
    }
  }
  Subscription.init(
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      plan: {
        type: DataTypes.ENUM('basic', 'premium', 'auto', 'trial'),
        allowNull: false,
        defaultValue: 'basic',
      },
      autoRenew: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'auto_renew' },
      status: {
        type: DataTypes.ENUM('active', 'expired', 'cancelled'),
        defaultValue: 'active',
      },
      startedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'started_at' },
      expiresAt: { type: DataTypes.DATE, field: 'expires_at' },
    },
    {
      sequelize,
      modelName: 'Subscription',
      tableName: 'subscriptions',
      underscored: true,
    }
  );
  return Subscription;
};

