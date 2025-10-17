// models/spotpayment.model.js
module.exports = (sequelize, DataTypes) => {
  const SpotPayment = sequelize.define(
    "SpotPayment",
    {
      user_id: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      total_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      percentage_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      tds: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      final_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      pair_count: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
      },
      level: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
      },
      spotcommission: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      totalspot: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      remarks: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      rewards_remark: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      user_name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      main_id: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      generalhealth: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      additional_rewards: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      pay_ids: {
        type: DataTypes.JSON,
        allowNull: true,
      },
    },
    {
      tableName: "spotpayments", // ✅ Explicit table name
      timestamps: true, // ✅ createdAt & updatedAt
    }
  );

  return SpotPayment;
};
