import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Active la validation automatique des DTOs !
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Supprime tout champ qui n'est pas déclaré dans le DTO
      forbidNonWhitelisted: true, // Renvoie une erreur s'il y a des champs en trop
    }),            
  );

  // --- Configuration de Swagger ---
  const config = new DocumentBuilder()
    .setTitle('API JDO Utilisateurs')
    .setDescription('L\'API pour la gestion unitaire et par lot des utilisateurs')
    .setVersion('1.0')
    .build();
    
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
  // --------------------------------

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
