module.exports = (sequelize, DataTypes) => {
    const Attributes = sequelize.define("Attributes", {
      name: DataTypes.STRING,
      slug: { type: DataTypes.STRING},
      status:{
        type:DataTypes.STRING,
        defaultValue:"Active"
      },
      user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    }, {
      hooks: {
        beforeCreate: attr => { if (!attr.slug) attr.slug = attr.name.toLowerCase(); },
        beforeUpdate: attr => { if (!attr.slug) attr.slug = attr.name.toLowerCase(); },
      }
    });
  
    Attributes.associate = (models) => {
        Attributes.hasMany(models.Terms, { as: 'associatedTerms', foreignKey: 'attributeId' });
    };
  
    return Attributes;
  };
  