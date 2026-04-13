import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global() // Rendra Prisma disponible dans toute l'app !
@Module({
  providers: [PrismaService],
  exports: [PrismaService], // Exporte le service pour que les autres modules puissent l'utiliser
})
export class PrismaModule {}
