const mongoose = require('mongoose')

let trackSchema= mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref : "users",
        required : [true,"please mention your User Id"]
    },
    foodId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"foods",
        required:[true,"Please mention the Food Id you ate"]
    },
    date:{
        type:String,
        required:[true,"Please mention the date"],
        default:()=>{
            const d = new Date()
            return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
        }
    },
    quantity:{
        type:Number,
        required:[true,"please mention quantity"],
        min:[0.01,"Quantity must be greater than 0"]
    }
},{timestamps:true})

let trackModel = mongoose.model("tracks",trackSchema)

module.exports = trackModel