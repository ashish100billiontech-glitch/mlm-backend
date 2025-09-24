
module.exports = (sequelize, DataTypes) => {
  const Image = sequelize.define("Image", {
    url: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.STRING
    },
    user_name: {
      type: DataTypes.STRING
    }
  });
  return Image;
};
