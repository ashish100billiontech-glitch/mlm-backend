const bcrypt = require("bcrypt")

module.exports = (sequelize, DataTypes) => {
    const MemberReg = sequelize.define("MemberReg", {
        fullname: {
            type: DataTypes.STRING,
        },
        fathername: {
            type: DataTypes.STRING,
        },
        address: {
            type: DataTypes.TEXT,
        },
        city: {
            type: DataTypes.STRING,
        },
        state: {
            type: DataTypes.STRING,
        },

        email: {
            type: DataTypes.STRING,
        },
        pincode: {
            type: DataTypes.STRING,
        },
        mobile: {
            type: DataTypes.STRING,
        },
        aadhar: {
            type: DataTypes.STRING,
        },
        pan: {
            type: DataTypes.STRING,
        },
        bankName: {
            type: DataTypes.STRING,
        },
        accountNumber: {
            type: DataTypes.STRING,
        },
        ifsc: {
            type: DataTypes.STRING,
        },
        nomineeName: {
            type: DataTypes.STRING,
        },
        nomineeRelation: {
            type: DataTypes.STRING,
        },
        nomineeId: {
            type: DataTypes.STRING,
        },
        referenceId: {
            type: DataTypes.STRING,
        },
        refrenceName: {
            type: DataTypes.STRING,
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        },
        main_id: {
            type: DataTypes.STRING
        },
        referIDOther: {
            type: DataTypes.TEXT
        },
        latitude:{
          type:DataTypes.STRING
        },
        longitude:{
          type:DataTypes.STRING
        },
        statusPay: {
            type: DataTypes.STRING,
            defaultValue: "Deactive"
        },
        google_address: {
            type: DataTypes.TEXT
        }
    }, {
        hooks: {
            beforeCreate: async (user) => {
                const lastUser = await MemberReg.findOne({
                    order: [['createdAt', 'DESC']]
                });

                let newUserId;

                if (lastUser && lastUser.referIDOther) {
                    // Extract number from the end of the last user_id
                    const match = lastUser.referIDOther.match(/^MLM(\d+)$/);
                    const lastNumber = match ? parseInt(match[1], 10) : 0;
                    newUserId = `MLM${lastNumber + 1}`;
                } else {
                    // Start from MLMSHREE1
                    newUserId = 'MLM1';
                }

                user.referIDOther = newUserId;
            }

        }
    }
    );


    return MemberReg;
}