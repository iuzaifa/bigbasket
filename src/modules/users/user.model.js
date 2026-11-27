const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLE } = require('../../enums');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
    phone: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false, // never returned in queries unless explicitly requested
    },
    role: {
      type: String,
      enum: Object.values(ROLE),
      default: ROLE.USER,
    },
    avatar: {
      url: String,
      publicId: String,
    },

    // Account state
    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },
    deletionRequestedAt: { type: Date, default: null },
    lastLoginAt: Date,

    // Tokens (stored hashed, never plain)
    refreshTokenHash: { type: String, select: false },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.refreshTokenHash;
        delete ret.emailVerificationTokenHash;
        delete ret.emailVerificationExpires;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Indexes
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });

// Hash password before saving (only when changed)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

// Compare a plain password with the stored hash
userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Was the password changed after the JWT was issued?
userSchema.methods.changedPasswordAfter = function (jwtIssuedAt) {
  if (!this.passwordChangedAt) return false;
  return this.passwordChangedAt.getTime() / 1000 > jwtIssuedAt;
};

// Create a one-time token; store only its hash, return the plain token to email
function createToken(doc, hashField, expiresField, minutes) {
  const token = crypto.randomBytes(32).toString('hex');
  doc[hashField] = crypto.createHash('sha256').update(token).digest('hex');
  doc[expiresField] = new Date(Date.now() + minutes * 60 * 1000);
  return token;
}

userSchema.methods.createPasswordResetToken = function () {
  return createToken(this, 'passwordResetTokenHash', 'passwordResetExpires', 15);
};

userSchema.methods.createEmailVerificationToken = function () {
  return createToken(this, 'emailVerificationTokenHash', 'emailVerificationExpires', 24 * 60);
};

module.exports = mongoose.model('User', userSchema);
