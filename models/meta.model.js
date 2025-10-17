module.exports = (sequelize, DataTypes) => {
  const metaDetails = sequelize.define("metaDetails", {
    title: {
      type: DataTypes.TEXT,
    },
    description: {
      type: DataTypes.TEXT,
    },
    keywords: {
      type: DataTypes.TEXT,
    },
    author: {
      type: DataTypes.TEXT,
    },
    icon: {
      type: DataTypes.STRING,
    },
    ogImage: {
      type: DataTypes.STRING,
    },
    scripts: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    user_id: {
      type: DataTypes.STRING,
    },
    user_name: {
      type: DataTypes.STRING,
    },
  });

  return metaDetails;
};
