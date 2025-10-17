module.exports = (sequelize, DataTypes) => {
    const GalleryImages = sequelize.define("GalleryImages", {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        gallery_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: "Galleries",
                key: "id"
            },
            onDelete: "CASCADE"
        },
        image_url: {
            type: DataTypes.STRING,
            allowNull: false
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    });

    return GalleryImages;
};
