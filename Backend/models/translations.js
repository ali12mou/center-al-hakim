import mongoose from 'mongoose';
import { localizedFields, localizedLimits } from '../data/localization.js';
const fields = Object.fromEntries(localizedFields.map(key => [key, ['topics', 'values', 'benefits'].includes(key) ? { type: [String], default: undefined } : { type: String, maxlength: localizedLimits[key] || 2000, trim: true }]));
const variant = new mongoose.Schema(fields, { _id: false, strict: 'throw' });
export const translationsField = { type: new mongoose.Schema({ en: variant, ar: variant }, { _id: false }), default: undefined };
