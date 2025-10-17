module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define("User", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false
    },
    full_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    password: {
      type: DataTypes.STRING,
    },
    googleId: {
      type: DataTypes.STRING,
    },
    profilePic: {
      type: DataTypes.STRING // URL of the profile picture
    },
    type: {
      type: DataTypes.STRING,
      defaultValue: "User"
    },
    user_id: {
      type: DataTypes.STRING,
    },
    main_id: {
      type: DataTypes.STRING,
    },
    extra: {
      type: DataTypes.STRING,
    },
    mobile: {
      type: DataTypes.STRING,
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: "Deactive"
    },

  }, {
    hooks: {
      beforeCreate: async (user) => {
        const lastUser = await User.findOne({
          order: [['createdAt', 'DESC']]
        });

        let newUserId;

        if (lastUser && lastUser.user_id) {
          // Extract number from the end of the last user_id
          const match = lastUser.user_id.match(/^MYMLM(\d+)$/);
          const lastNumber = match ? parseInt(match[1], 10) : 0;
          newUserId = `MYMLM${lastNumber + 1}`;
        } else {
          // Start from MYMLM1
          newUserId = 'MYMLM1';
        }

        user.user_id = newUserId;
      }

    }
  });

  return User;
}
