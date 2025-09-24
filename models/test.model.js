module.exports = (sequelize, DataTypes) => {
  const Test = sequelize.define("Test", {
    user_id: {
      type: DataTypes.STRING,
      primaryKey: true,
    },
    full_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    referred_by: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  }, {
    tableName: "tests",
    timestamps: false,
  });

  Test.associate = (models) => {
    Test.belongsTo(models.Test, {
      foreignKey: "referred_by",
      as: "referrer",
    });

    Test.hasMany(models.Test, {
      foreignKey: "referred_by",
      as: "referrals",
    });
  };

  return Test;
};
