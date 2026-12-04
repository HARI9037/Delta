import mongoose from "mongoose";
import { createModel, addCommonMethods } from "./baseModel.js";

const availabilitySchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      required: [true, "Teacher ID is required"],
      index: true,
    },
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      // Format expected: "YYYY-MM-DD"
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      trim: true,
      // Format expected: "HH:MM" in 24-hour format
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      trim: true,
      // Format expected: "HH:MM" in 24-hour format
    },
    mode: {
      type: String,
      enum: ["Online", "Offline", "Both"],
      default: "Online",
    },
    enabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Minimum number of students required to fill a slot before it closes
export const MIN_STUDENTS_PER_SLOT = 4;

addCommonMethods(availabilitySchema);

export const Availability = createModel("Availability", availabilitySchema);
export default Availability;