module.exports = (sequelize, DataTypes) => {
  const NewInvoice = sequelize.define("NewInvoice", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    customer_id: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    customer_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    invoice_number: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    order_number: {
      type: DataTypes.INTEGER,
    },
    invoice_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    terms: {
      type: DataTypes.STRING,
    },
    due_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    sales_person_id: {
      type: DataTypes.STRING,
    },
    sales_person_name: {
      type: DataTypes.STRING,
    },
    items: {
      type: DataTypes.JSON,
    },
    subtotal: {
      type: DataTypes.FLOAT,
    },
    discount_amount: {
      type: DataTypes.FLOAT,
    },
    advance_payment: {
      type: DataTypes.FLOAT,
    },
    tax: {
      type: DataTypes.FLOAT,
    },
    shipping: {
      type: DataTypes.FLOAT,
    },
    pending: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    grand_total: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    customer_note: {
      type: DataTypes.TEXT,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    dpstatus: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Published',
    },
    created_by: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'admin',
    },
    user_id: {
      type: DataTypes.STRING,
    },
    user_name: {
      type: DataTypes.STRING,
    },
    pay_id: {
      type: DataTypes.STRING,
    },
  }, {
    tableName: 'NewInvoice',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['invoice_number', 'user_id']
      },
      {
        unique: true,
        fields: ['order_number', 'user_id']
      }
    ]
  }

  );


  return NewInvoice;
}