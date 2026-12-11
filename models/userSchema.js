const mongoose = require('mongoose')

let userSchema = mongoose.Schema({
    name:{
        type:String,
        required : [true,"Name is Required"],
        minlength : [3,"Name should be atleast 3 Characters"]
    },
    age:{
        type:Number,
        required : [true,"Age is required"],
        min:[10,"Minimum age is 10"]
    },
    email:{
        type : String,
        unique : [true,"Email Already exists"],
        required:[true,"Email is Required"]
    },
    password:{
        type:String,
        required:[true,"Password is Required"],
        minlength:[8,"Minimum 8 characters should be entered"]
    },
    height:{
        type:Number,
        required:[true,"Height is required"]
    },
    weight:{
        type:Number,
        required : [true,"Weight Field is Mandatory"]
    },
    role:{
        type:String,
        required : [true,"Role Field is mandatory"],
        enum:["user","admin"]
    }
},{timestamps:true})

let userModel = mongoose.model("users",userSchema)

// to export only useraModel as schema is not require
module.exports = userModel