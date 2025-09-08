
export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  role: 'Admin'|'Owner'|'Renter';
}
