module.exports = (sequelize, DataTypes) => {
    const SpotPayment = sequelize.define("SpotPayment", {
        user_id: {
            type: DataTypes.STRING
        },
        total_amount: {
            type: DataTypes.DECIMAL(10, 2),
        },
        percentage_amount: {
            type: DataTypes.DECIMAL(10, 2),
        },
        tds: {
            type: DataTypes.DECIMAL(10, 2),
        },
        final_amount: {
            type: DataTypes.DECIMAL(10, 2),
        },
        pair_count: {
            type: DataTypes.DECIMAL(10, 2),
        },
        level: {
            type: DataTypes.DECIMAL(10, 2),
        },
        spotcommission: {
            type: DataTypes.DECIMAL(10, 2)
        },
        totalspot: {
            type: DataTypes.DECIMAL(10, 2)
        },
        remarks: {
            type: DataTypes.TEXT
        },
        rewards_remark: {
            type: DataTypes.TEXT
        },
        user_name: {
            type: DataTypes.STRING
        },
        main_id: {
            type: DataTypes.STRING,
        },
        generalhealth: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,

        },
        additional_rewards: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        }
    })
    return SpotPayment
}