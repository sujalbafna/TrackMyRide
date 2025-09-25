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
  // Student specific
  rollNumber?: string;
  department?: string;
  year?: number;
  busId?: string;
  // Faculty specific
  employeeCode?: string;
  designation?: string;
  // Driver Specific
  licenseNumber?: string;
  yearsOfExperience?: number;
  routeId?: string;
};

export type Bus = {
  id: string;
  licensePlate: string;
  capacity: number;
  driverId?: string;
  currentLatitude?: number;
  currentLongitude?: number;
};
