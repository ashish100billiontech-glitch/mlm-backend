module.exports = (sequelize, DataTypes) => {
    const allcategory = sequelize.define("allcategory", {

        category: DataTypes.STRING,
        status: {
            type: DataTypes.STRING,

        },
        position: {
            type: DataTypes.STRING
        },
        item: {
            type: DataTypes.JSON
        },
        icon: {
            type: DataTypes.STRING

        },
        main_id: {
            type: DataTypes.STRING
        },
        main_name: {
            type: DataTypes.STRING
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }

    },

    );


    return allcategory;
}