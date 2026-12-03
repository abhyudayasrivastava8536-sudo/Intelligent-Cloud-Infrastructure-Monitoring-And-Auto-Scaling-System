const mongoose = require("mongoose");

const scalingEventSchema = new mongoose.Schema(
  {
    time: { type: Date, default: Date.now },
    action: { type: String, enum: ["SCALE_OUT", "SCALE_IN"], required: true },
    reason: { type: String, required: true },
    instancesBefore: { type: Number, required: true },
    instancesAfter: { type: Number, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("ScalingEvent", scalingEventSchema);