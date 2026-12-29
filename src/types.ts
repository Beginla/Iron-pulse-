export type UserRole = 'owner' | 'customer';
export type BillingCycle = 'monthly' | 'quarterly' | 'yearly';
export type PaymentMethod = 'upi' | 'card' | 'razorpay' | 'stripe' | 'cash';
export type AttendanceMethod = 'search' | 'toggle' | 'qr';
export type ProductCategory = 'protein' | 'pre-workout' | 'recovery' | 'accessories' | 'wellness';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type MemberStatus = 'active' | 'expiring' | 'expired' | 'pending' | 'frozen' | 'exited';
export type MemberPaymentStatus = 'paid' | 'pending' | 'overdue';
export type NotificationCategory = 'payment' | 'nutrition' | 'slot' | 'attendance';
export type SlotPeriod = 'Morning' | 'Evening';

export interface TimeSlot {
  id: string;
  label: string;
  period: SlotPeriod;
  startTime: string;
  endTime: string;
  capacity: number;
  enrolled: number;
}

export interface MembershipPlan {
  id: string;
  name: string;
  billingCycle: BillingCycle;
  price: number;
  durationDays: number;
  features: string[];
  popular?: boolean;
}

export interface MealItem {
  id: string;
  name: string;
  time: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  foods: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  activeGymId?: string;
  photoUrl?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  fitnessGoal?: string;
  preferredSlot?: SlotPeriod;
  emergencyContact?: string;
}

export interface Gym {
  id: string;
  ownerId: string;
  name: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  area: string;
  phone: string;
  imageUrl: string;
  galleryImages?: string[];
  rating: number;
  reviewCount: number;
  minMonthlyPrice: number;
  amenities: string[];
  slots: TimeSlot[];
  plans: MembershipPlan[];
  trainerName: string;
  trainerPhone?: string;
  trainerPhotoUrl?: string;
  trainerBio: string;
  trainerExperience: string;
  checkInCode: string;
  upiId?: string;
  paymentLink?: string;
  published: boolean;
}

export interface Member {
  id: string;
  gymId: string;
  ownerId: string;
  userId: string;
  name: string;
  age?: number;
  photoUrl?: string;
  email: string;
  phone: string;
  membershipCode: string;
  planId: string;
  planName: string;
  planPrice: number;
  slotId: string;
  slotLabel: string;
  status: MemberStatus;
  paymentStatus: MemberPaymentStatus;
  startDate: string;
  endDate: string;
  attendanceCount: number;
  streakDays: number;
  isCheckedIn: boolean;
  lastCheckInAt: string;
  joinedByMember?: boolean;
  frozenAt?: string;
  freezeReason?: string;
  exitedAt?: string;
  exitReason?: string;
}

export interface AttendanceLog {
  id: string;
  gymId: string;
  ownerId: string;
  memberId: string;
  memberUserId: string;
  memberName: string;
  slotId: string;
  slotLabel: string;
  dateStr: string;
  checkInTime: string;
  checkOutTime?: string;
  method: AttendanceMethod;
  checkInCode?: string;
  status: 'in' | 'out';
}

export interface PaymentRecord {
  id: string;
  gymId: string;
  ownerId: string;
  memberId: string;
  userId: string;
  memberName: string;
  planId: string;
  planName: string;
  billingCycle: BillingCycle;
  amount: number;
  method: PaymentMethod;
  status: 'paid' | 'pending' | 'refunded';
  receiptNumber: string;
  paidDate: string;
  validUntil: string;
}

export interface DietPlan {
  id: string;
  gymId: string;
  ownerId: string;
  title: string;
  goal: string;
  targetScope: 'individual' | 'tier';
  memberId?: string;
  memberUserId?: string;
  memberName?: string;
  tierName?: string;
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  hydrationLiters: number;
  notes: string;
  meals: MealItem[];
}

export interface Product {
  id: string;
  gymId: string;
  ownerId: string;
  name: string;
  category: ProductCategory;
  price: number;
  description: string;
  usageGuide: string;
  stockStatus: StockStatus;
  imageUrl?: string;
  buyLink?: string;
  featured?: boolean;
  active: boolean;
}

export interface Review {
  id: string;
  gymId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  dateStr: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  gymId: string;
  title: string;
  body: string;
  category: NotificationCategory;
  read: boolean;
  timeLabel: string;
  amountDue?: number;
  upiId?: string;
  paymentLink?: string;
}

export type OwnerSection = 'overview' | 'members' | 'onboarding' | 'payments' | 'attendance' | 'nutrition' | 'products';
export type CustomerSection = 'discover' | 'membership' | 'attendance' | 'nutrition' | 'products' | 'profile';
export type PlatformRole = 'super_admin' | 'gym_owner' | 'gym_member';
export type PlanCode = 'owner_monthly' | 'member_15d';

export interface SubscriptionPlan {
  code: PlanCode;
  role: 'gym_owner' | 'gym_member';
  name: string;
  priceInr: number;
  amountPaise: number;
  trialDays: number;
  durationDays: number;
  intervalLabel: string;
  badge: string;
  description: string;
  features: string[];
}

