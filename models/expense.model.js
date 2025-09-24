module.exports = (sequelize, DataTypes) => {
  const Expense = sequelize.define("Expense", {
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    receipt: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    category: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    amount: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    invoiceNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    customer: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: 'active',
    },
    user_id: {
      type: DataTypes.STRING,
    },
    user_name: {
      type: DataTypes.STRING,
    },
    extra: {
      type: DataTypes.STRING,
    },
    extra1: {
      type: DataTypes.STRING,

    },
    extra2: {
      type: DataTypes.STRING,
    },
    extraArray: {
      type: DataTypes.JSON,
    },
    extraArray1: {
      type: DataTypes.JSON,
    },
  },

  );


  return Expense;
}