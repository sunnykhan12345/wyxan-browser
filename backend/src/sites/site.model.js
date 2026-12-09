import mongoose from 'mongoose';

const siteSchema = new mongoose.Schema(
  {
    address: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    html: { type: String, required: true },
    author: { type: String, required: true, trim: true },
    strippedText: { type: String, required: true, default: '' },
  },
  { timestamps: true },
);

siteSchema.index({ strippedText: 'text' });

const Site = mongoose.model('Site', siteSchema);

export default Site;
