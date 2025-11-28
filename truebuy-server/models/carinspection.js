'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class CarInspection extends Model {
    static associate(models) {
      CarInspection.belongsTo(models.User, { foreignKey: 'userId' });
    }
  }
  CarInspection.init(
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      ownerName: { type: DataTypes.STRING, field: 'owner_name' },
      carMake: { type: DataTypes.STRING, field: 'car_make' },
      carModel: { type: DataTypes.STRING, field: 'car_model' },
      carYear: { type: DataTypes.STRING, field: 'car_year' },
      vin: DataTypes.STRING,
      mileage: DataTypes.STRING,
      conditionNotes: { type: DataTypes.TEXT, field: 'condition_notes' },
      imagesJson: { type: DataTypes.JSON, field: 'images_json' },
    },
    {
      sequelize,
      modelName: 'CarInspection',
      tableName: 'car_inspections',
      underscored: true,
    }
  );
  return CarInspection;
};

