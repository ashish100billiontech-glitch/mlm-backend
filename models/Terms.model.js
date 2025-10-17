module.exports = (sequelize, DataTypes) => {
    const Terms = sequelize.define("Terms", {
      name: DataTypes.STRING,
      slug: { type: DataTypes.STRING },
      unit: { type: DataTypes.STRING },
      user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        },
      status:{
        type:DataTypes.STRING,
        defaultValue:"Active"
      },
      attributeId: {
        type: DataTypes.INTEGER,
        references: { model: 'Attributes', key: 'id' },
        onDelete: 'CASCADE',
      }
    }, 
  
  );
  
    Terms.associate = (models) => {
      Terms.belongsTo(models.Attributes, { as: 'attribute', foreignKey: 'attributeId' });
    };
  
    return Terms;
  };
  