const multer=require("multer")



const upload =multer({
    storage:multer.memoryStorage(),
    limits:{
        fileSize:3*1024*1024 //3MB
    },
    fileFilter:(req,file,cb)=>{
        // Only PDFs can be parsed by pdf-parse; anything else would silently produce an empty resume
        if(file.mimetype==="application/pdf"||/\.pdf$/i.test(file.originalname||"")){
            return cb(null,true)
        }
        const err=new Error("Only PDF resumes are supported")
        err.isUploadError=true
        cb(err)
    }
})


module.exports=upload