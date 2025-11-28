'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Subscription, { foreignKey: 'userId' });
      User.hasMany(models.Verification, { foreignKey: 'userId' });
      User.hasMany(models.CarInspection, { foreignKey: 'userId' });
      User.hasMany(models.LiveSession, { foreignKey: 'userId' });
    }
  }
  User.init(
    {
      email: { type: DataTypes.STRING, allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING, field: 'password_hash' },
      name: DataTypes.STRING,
      provider: { type: DataTypes.ENUM('password', 'google'), defaultValue: 'password' },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
      underscored: true,
    }
  );
  return User;
};

