const mongoose  = require("mongoose");


/**
 * - job description :String
 * - resume text :String
 * - Self description :String
 * 
 * -- matchScore : Number
 * 
 * - Technical questions :
 *  [{
 *      question:"",
 *      intention:"",
 *      answers:"",
 *  }]
 * - Behavioral question :
 * [{
 *      question:"",
 *      intention:"",
 *      answers:"",
 *  }]
 * - Skill gaps :[{
 *      skill:"",
 *      severity:{
 *          type: String,
 *          enum: ["low","medium","high"]
 * }
 * - preparation plan :[{
 *      day:Number,
 *      focus: String,
 *      tasks:[String],
 * 
 * }]
 */


const technicalQuestionSchema=new mongoose.Schema({
    question:{
        type:String,
        required:[true,"Technical question is required"]
    },
    intention:{
         type:String,
        required:[true,"Intention is required"]
    },
    answer:{
         type:String,
        required:[true,"Answer is required"]
    },
    // Short topic such as "GraphQL", used to find weak skills
    skill:{
        type:String,
        default:""
    }
},{
    _id:false,
    }
)

const behavioralQuestionSchema=new mongoose.Schema({
    question:{
        type:String,
        required:[true,"Technical question is required"]
    },
    intention:{
         type:String,
        required:[true,"Intention is required"]
    },
    answer:{
         type:String,
        required:[true,"Answer is required"]
    },
    // Short topic such as "GraphQL", used to find weak skills
    skill:{
        type:String,
        default:""
    }
},{
    _id:false,
    }
)

const skillGapSchema=new mongoose.Schema({
    skill:{
        type:String,
        required:[true,"Skill is required"]
    },
    severity:{
        type:String,
        enum:["low","medium","high"],
        required:[true,"Severity is required"]
    },
    bulletFix:{
        type:String,
        default:""
    },
    advice:{
        type:String,
        default:""
    }
},{
    _id:false
})

const preparationPlanSchema=new mongoose.Schema({
   day:{
        type:Number,
        required:[true,"day is required"]
    },
    focus:{
        type:String,
        required:[true,"Focus is required"]
    },
    tasks:{
        type:[String],
        required:[true,"tasks is required"]
    }
},{
    _id:false
})



const interviewReportSchema=new mongoose.Schema({
    jobDescription:{
        type:String,
        required:[true,"Job description is required"]
    },
    resume:{
        type:String,
        
    },
    selfDescription:{
        type:String,
    },
    matchScore:{
        type:Number,
        min:0,
        max:100,
    },
    technicalQuestion:[technicalQuestionSchema],
    behavioralQuestion:[behavioralQuestionSchema],
    skillGaps:[skillGapSchema],
    matchedSkills:{
        type:[String],
        default:[]
    },
    elevatorPitch:{
        pitch: String,
        hook: String,
        coreProof: String,
        closer: String,
        keyKeywords: [String],
        check: String,
        estimatedSeconds: Number
    },
    preparationPlan:[preparationPlanSchema],
    // What the job asks for, and how each part of the score was counted
    requirements:[{
        _id:false,
        skill:String,
        aliases:[String],
        importance:{ type:String, enum:["must","nice"] }
    }],
    scoreParts:[{
        _id:false,
        key:String,
        label:String,
        found:Number,
        total:Number,
        points:Number,
        max:Number,
        detail:String
    }],
    // Same job description → same requirements → same score
    jobHash:{
        type:String,
        default:""
    },
    interviewDate:{
        type:Date,
        default:null
    },
    // Finished road map tasks as "day-task", for example "2-0"
    doneTasks:{
        type:[String],
        default:[]
    },
    // Missing skills the person says they have now added to their resume
    addedSkills:{
        type:[String],
        default:[]
    },
    resumeDraft:{
        type:mongoose.Schema.Types.Mixed,
        default:null
    },
    coverLetter:{
        text:{ type:String, default:"" },
        check:{ type:String, default:"" }
    },
    application:{
        status:{ type:String, enum:["saved","applied","interview","offer","closed"], default:"saved" },
        company:{ type:String, default:"" },
        appliedOn:{ type:Date, default:null },
        followUpOn:{ type:Date, default:null },
        notes:{ type:String, default:"" }
    },
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users"
    },
    title:{
        type:String,
        required:[true,"Title is required"]
    },
    isValid:{
        type:Boolean,
        default:true
    },
    errorMessage:{
        type:String,
        default:""
    }
},


{
    timestamps:true
})

const interviewReportModel=mongoose.model("InterviewReport",interviewReportSchema);

module.exports=interviewReportModel