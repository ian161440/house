const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    landlord: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            required: true
        },
        coordinates: {
            type: [Number],
            required: true
        },
        address: {
            type: String,
            required: true
        }
    },
    price: {
        type: Number,
        required: true
    },
    deposit: {
        type: Number,
        required: true
    },
    rentType: {
        type: String,
        enum: ['entire', 'shared'],
        required: true
    },
    rentPeriod: {
        type: String,
        enum: ['short', 'long'],
        required: true
    },
    facilities: [{
        type: String,
        enum: ['washingMachine', 'refrigerator', 'airConditioner', 'naturalGas', 'broadband']
    }],
    independentBathroom: {
        type: Boolean,
        default: false
    },
    independentToilet: {
        type: Boolean,
        default: false
    },
    nearbyTransport: [{
        type: {
            type: String,
            enum: ['subway', 'bus'],
            required: true
        },
        name: String,
        distance: String
    }],
    description: String,
    images: [String],
    paymentMethod: {
        type: String,
        enum: ['monthly', 'quarterly', 'yearly'],
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// 创建地理空间索引
propertySchema.index({ 'location.coordinates': '2dsphere' });

module.exports = mongoose.model('Property', propertySchema);
