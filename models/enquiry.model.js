module.exports = (sequelize, DataTypes) => {
    const enquiry = sequelize.define("enquiry", {
       name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    mobile: {
        type: DataTypes.STRING,
    },
    description: {
        type: DataTypes.TEXT,
    },
    property_id: {
        type: DataTypes.STRING,
    },
    property_name: {
        type: DataTypes.STRING,
    },
    type: {
        type: DataTypes.STRING,
    },
    user_id: {
        type: DataTypes.STRING,
    },
    user_phone: {
        type: DataTypes.STRING,
    },
    role: {
        type: DataTypes.STRING,
    },
    extra: {
        type: DataTypes.STRING,
    },
    status: {
        type: DataTypes.STRING,
    },
    email: {
        type: DataTypes.STRING,
    },
    enquiry_source: {
        type: DataTypes.STRING
    },
    source: {
        type: DataTypes.STRING
    },
    remainder_date: {
        type: DataTypes.STRING,
    },
    remainder_time: {
        type: DataTypes.STRING,
    },
   
    type_customer: {
        type: DataTypes.STRING,
    },
    mark: {
        type: DataTypes.STRING,
        defaultValue: "New"
    },
    assigned_to: {
        type: DataTypes.STRING
    },
    staff_id: {
        type: DataTypes.STRING
    },
    staff_name: {
        type: DataTypes.STRING
    },
    enquiry_status: {
        type: DataTypes.STRING
    },
    connected_time: {
        type: DataTypes.STRING,
    },
    followup_date: {
        type: DataTypes.DATE
    },
    followup_time: {
        type: DataTypes.STRING
    },
    followup_description: {
        type: DataTypes.STRING
    },
    followup_status: {
        type: DataTypes.STRING
    },
    followup_assigned_to: {
        type: DataTypes.STRING
    },
    star: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    archieve: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    rating: {
        type: DataTypes.STRING,
    },
    rate_message: {
        type: DataTypes.STRING,
    },
    address: {
        type: DataTypes.STRING,
    },
    city: {
        type: DataTypes.STRING,
    },
    pincode: {
        type: DataTypes.STRING,
    },
    type_customer: {
        type: DataTypes.STRING,
    },
    remark: {
        type: DataTypes.TEXT,
    },
    extra1: {
        type: DataTypes.STRING
    },
    extra2: {
        type: DataTypes.STRING
    },
    extra3: {
        type: DataTypes.STRING
    },
    extraArray1: {
        type: DataTypes.JSON
    },
    monthlySalary: {
        type: DataTypes.TEXT
    },
    borrowAmount: {
        type: DataTypes.STRING
    },
    business_name:{
        type:DataTypes.STRING
    },
    assigned_date:{
        type:DataTypes.STRING
    }
    },
    );
    return enquiry;
};

