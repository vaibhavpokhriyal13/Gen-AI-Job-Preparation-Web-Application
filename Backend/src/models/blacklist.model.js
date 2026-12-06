const mongoose=require("mongoose")


const blacklistTokenSchema=new mongoose.Schema({
    token:{
        type:String,
        required:[true,"token is required to be added in blacklist"]
    },
    // JWTs expire after 1 day, so blacklisted entries can be dropped after that
    createdAt:{
        type:Date,
        default:Date.now,
        expires:60*60*24
    }
},{
    timestamps:true
})

const tokenBlacklistModel=mongoose.model("blacklistTokens",blacklistTokenSchema)

module.exports =tokenBlacklistModel