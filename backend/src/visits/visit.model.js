import mongoose from 'mongoose';

const visitSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  address: { type: String, required: true, trim: true },
  at: { type: Date, required: true, default: Date.now },
  via: {
    type: String,
    required: true,
    enum: ['typed', 'link', 'back', 'forward', 'history', 'search'],
  },
  found: { type: Boolean, required: true },
});

visitSchema.index({ userId: 1, at: -1 });

const Visit = mongoose.model('Visit', visitSchema);

export default Visit;
