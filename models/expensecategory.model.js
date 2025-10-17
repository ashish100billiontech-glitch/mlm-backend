module.exports = (sequelize, DataTypes) => {
  const expenseCategory = sequelize.define("expenseCategory", {
     catgeory: {
        type: DataTypes.STRING,
    },
    description: {
        type: DataTypes.STRING,
    },
    status: {
        type: DataTypes.STRING,
    },
    position:{
        type: DataTypes.STRING,
    },
    user_id: {
        type: DataTypes.STRING,
    },
    user_name: {
        type: DataTypes.STRING,
    },
  },

  );


  return expenseCategory;
}