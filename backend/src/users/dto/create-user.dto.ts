import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'Adresse email unique de l\'utilisateur',
    example: 'votremail@domaine.com',
  })
  @IsEmail({}, { message: 'L\'email renseigné n\'est pas valide' })
  @IsNotEmpty({ message: 'L\'email est obligatoire' })
  email: string;

  @ApiProperty({
    description: 'Mot de passe (minimum 6 caractères)',  
    example: 'MonMotDePasse123',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le mot de passe est obligatoire' })
  @MinLength(6, { message: 'Le mot de passe doit contenir au moins 6 caractères' })
  password: string;

  @ApiPropertyOptional({
    description: 'Rôle de l\'utilisateur (par défaut: USER)',
    example: 'USER',
    default: 'USER',
  })
  @IsString()
  @IsOptional()
  role?: string;
}
