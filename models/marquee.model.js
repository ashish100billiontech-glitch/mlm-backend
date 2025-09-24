
module.exports = (sequelize, DataTypes) => {
    const Marquee = sequelize.define("Marquee", {
        heading: {
            type: DataTypes.TEXT,
        },
        sub_heading: {
            type: DataTypes.STRING,
        },
        type: {
            type: DataTypes.STRING,
        },
        date: {
            type: DataTypes.STRING,
        },
        link: {
            type: DataTypes.STRING,
        },
        status: {
            type: DataTypes.STRING,
            defaultValue: "Active"
        },
        user_id: {
            type: DataTypes.STRING,
        },
        user_name: {
            type: DataTypes.STRING,
        },
        extra1: {
            type: DataTypes.STRING,
            defaultValue: "Pending"
        },
        extra2: {
            type: DataTypes.STRING,
        },
        extra3: {
            type: DataTypes.STRING,
        },
        extraarray1: {
            type: DataTypes.JSON,
        },
        role: {
            type: DataTypes.STRING,
        },
        main_id:{
            type: DataTypes.STRING,
        }
    });

    return Marquee;
};

