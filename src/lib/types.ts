export type UserProfile = {
  id: string;
  userType: 'student' | 'faculty' | 'driver' | 'admin';
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactNumber?: string;
  stopId?: string;
};
