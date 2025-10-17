

module.exports=(sequelize,DataTypes)=>{
  const PairCount=sequelize.define("PairCount",{
    user_id:{
        type:DataTypes.STRING
    },
    user_name:{
        type:DataTypes.STRING
    },
    total_pairs: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
    },
    main_id:{
        type:DataTypes.STRING
    }
  })
  return PairCount
}