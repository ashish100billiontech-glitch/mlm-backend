module.exports = (sequelize, DataTypes) => {
    const Gallery = sequelize.define("Gallery", {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        title: {
            type: DataTypes.STRING,
            unique: true,
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
        },
        product_name: {
            type: DataTypes.STRING,
        },
        product_description: {
            type: DataTypes.STRING,
        },
        remark: {
            type: DataTypes.STRING,
        },
        main_image: { 
            type: DataTypes.STRING,
            allowNull: true
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    });

    return Gallery;
};
