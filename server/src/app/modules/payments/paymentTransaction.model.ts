import { model, Schema, Types } from "mongoose";

export enum PaymentTransactionStatus {
  PENDING = "PENDING",
  PAID = "PAID",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED",
}

export interface IPaymentTransaction {
  _id?: Types.ObjectId;
  tranId: string;
  companyId: Types.ObjectId;
  initiatedBy: Types.ObjectId;
  amount: number;
  currency: string;
  status: PaymentTransactionStatus;
  valId?: string;
  bankTranId?: string;
  cardType?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const paymentTransactionSchema = new Schema<IPaymentTransaction>(
  {
    tranId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    companyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    initiatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      required: true,
      default: "BDT",
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(PaymentTransactionStatus),
      default: PaymentTransactionStatus.PENDING,
      required: true,
    },
    valId: {
      type: String,
      default: "",
      trim: true,
    },
    bankTranId: {
      type: String,
      default: "",
      trim: true,
    },
    cardType: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

paymentTransactionSchema.index({ companyId: 1, createdAt: -1 });

export const PaymentTransaction = model<IPaymentTransaction>(
  "PaymentTransaction",
  paymentTransactionSchema
);
