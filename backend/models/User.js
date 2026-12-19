import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Passwords are NEVER stored as-is, only as a bcrypt hash. "select: false" hides them from normal queries.
    passwordHash: { type: String, required: true, select: false },
    // An account becomes "verified" once the person enters the OTP we email them.
    verified: { type: Boolean, default: false },
    // One active one-time-code at a time (for email verification OR password reset).
    // We store only a hash of the code, never the code itself.
    otp: {
      type: new mongoose.Schema(
        {
          hash: String,
          purpose: { type: String, enum: ["verify", "reset", "delete"] },
          expiresAt: Date,
          attempts: { type: Number, default: 0 },
          sentAt: Date,
        },
        { _id: false }
      ),
      select: false,
      default: undefined,
    },
    // Used to log out old sessions when the password changes.
    passwordChangedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
