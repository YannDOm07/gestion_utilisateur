import { ConflictException, Injectable, OnModuleInit, Logger, BadRequestException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import * as xlsx from 'xlsx';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name); // Pour afficher de beaux messages dans la console

  // On injecte le PrismaService et le ConfigService
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  // Cette méthode s'exécute automatiquement au lancement de l'application !
  async onModuleInit() {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');

    // On vérifie que les variables sont bien dans le .env
    if (!adminEmail || !adminPassword) {
      this.logger.warn("Variables ADMIN_EMAIL ou ADMIN_PASSWORD non trouvées. Aucun admin créé par défaut.");
      return;
    }

    // L'admin existe-t-il déjà ?
    const adminExists = await this.prisma.user.findUnique({
      where: { email: adminEmail },
    });

    if (!adminExists) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      
      await this.prisma.user.create({
        data: {
          email: adminEmail,
          password: hashedPassword,
          role: 'ADMIN', // On force le rôle ADMIN ici
        },
      });

      this.logger.log(`Compte administrateur créé par défaut avec l'email: ${adminEmail}`);
    } else {
      this.logger.log('Le compte administrateur est bien présent en base.');
    }
  }

  async create(createUserDto: CreateUserDto) {
    // 1. On vérifie si l'email existe déjà
    const userExists = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (userExists) {
      // 409 Conflict lancé automatiquement par NestJS !
      throw new ConflictException('Un utilisateur avec cet email existe déjà.');
    }

    // 2. On "Hash" le mot de passe
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(createUserDto.password, saltRounds);

    // 3. On crée l'utilisateur en BDD (en remplaçant le mot de passe en clair par le hash)
    const newUser = await this.prisma.user.create({
      data: {
        ...createUserDto,
        password: hashedPassword,
      },
    });

    // 4. On extrait le mot de passe pour ne garder que le reste (userWithoutPassword)
    const { password, ...userWithoutPassword } = newUser;
    
    // On renvoie la réponse propre !
    return userWithoutPassword;
  }

  async importFromExcel(fileBuffer: Buffer) {
    if (!fileBuffer) {
      throw new BadRequestException("Aucun fichier fourni.");
    }

    // 1. Lire le fichier et prendre la première feuille Excel
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    
    // 2. Transformer la feuille en tableau d'objets JSON
    const rows = xlsx.utils.sheet_to_json<any>(sheet);

    let importees = 0;
    let ignorees = 0;
    const erreurs: string[] = [];

    // 3. Boucler sur chaque ligne du tableau (en lot)
    for (const [index, row] of rows.entries()) {
      try {
        // Gérer les minuscules / majuscules dans l'en-tête de la colonne Excel
        const email = row.email || row.Email;
        const rawPassword = row.password || row.Password;
        const role = row.role || row.Role || 'USER'; // Si le rôle n'existe pas, on met 'USER' par défaut

        const rowNumber = index + 2; // +1 pour l'index, +1 car en Excel la ligne 1, c'est l'en-tête

        // Validation du format 
        if (!email || !rawPassword) {
          ignorees++;
          erreurs.push(`Ligne ${rowNumber}: Email ou Mot de passe manquant.`);
          continue; // On passe à la ligne suivante
        }

        // Gestion des doublons
        const existing = await this.prisma.user.findUnique({ where: { email } });
        if (existing) {
          ignorees++;
          erreurs.push(`Ligne ${rowNumber}: L'email ${email} existe déjà.`);
          continue;
        }

        // Hachage du mot de passe en lot
        const hashedPassword = await bcrypt.hash(rawPassword.toString(), 10);

        // Insertion en base
        await this.prisma.user.create({
          data: {
            email,
            password: hashedPassword,
            role,
          }
        });
        importees++;
        
      } catch (e) {
        ignorees++;
        erreurs.push(`Ligne ${index + 2}: Erreur inattendue (${e.message})`);
      }
    }

    // 4. Retourner le rapport d'importation
    return {
      message: "Rapport d'importation",
      importees,
      ignorees,
      erreurs
    };
  }

  async findAll(query: { page?: string, limit?: string, role?: string, sortBy?: string, order?: 'asc'|'desc' }) {
    // 1. Convertir 'page' et 'limit' en nombres (Valeurs par défaut: page 1, max 10 résultats)
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    // 2. Construire la condition de filtre (Where)
    const whereCondition: any = {
      deletedAt: null, // On ne veut QUE les utilisateurs actifs
    };

    if (query.role) {
      whereCondition.role = query.role.toUpperCase();
    }

    // 3. Gérer le tri (OrderBy)
    const orderBy: any = {};
    if (query.sortBy) {
      orderBy[query.sortBy] = query.order || 'asc';
    } else {
      orderBy.createdAt = 'desc'; // Tri par défaut sur les plus récents
    }

    // 4. Lancer les requêtes Prisma en parallèle (Une pour la liste, une pour le total)
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: whereCondition,
        skip: skip,
        take: limit,
        orderBy: orderBy,
      }),
      this.prisma.user.count({ where: whereCondition }),
    ]);

    // 5. Nettoyer les mots de passe avant de les envoyer
    const safeUsers = users.map(user => {
      const { password, ...safeData } = user;
      return safeData;
    });

    // 6. Calculer et retourner les métadonnées de pagination
    const lastPage = Math.ceil(total / limit);

    return {
      data: safeUsers,
      meta: {
        total,
        page,
        limit,
        lastPage,
      }
    };
  }

  findOne(id: string) {
    return `This action returns a #${id} user`;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    // Si l'utilisateur envoie un nouveau mot de passe, on doit le re-crypter
    if (updateUserDto.password) {
      const saltRounds = 10;
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, saltRounds);
    }

    // On demande à Prisma de mettre à jour l'utilisateur via son ID
    try {
      const updatedUser = await this.prisma.user.update({
        where: { id }, // L'ID cible
        data: updateUserDto, // Les nouvelles données modifiées
      });

      // Toujours exclure le mot de passe avant de renvoyer la réponse
      const { password, ...userWithoutPassword } = updatedUser;
      return userWithoutPassword;

    } catch (error) {
      // Prisma renvoie une erreur très spécifique (P2025) si l'utilisateur n'existe pas en base
      throw error;
    }
  }

  async remove(id: string) {
    // 1. D'abord, on vérifie que l'utilisateur existe (sinon Erreur 404 automatique avec Prisma ou on check manuellement)
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user || user.deletedAt) {
      const { NotFoundException } = require('@nestjs/common');
      throw new NotFoundException(`L'utilisateur n'existe pas ou est déjà supprimé.`);
    }    

    // 2. Soft Delete : Au lieu de vraiment supprimer, on remplit la date de suppression
    // ASTUCE : On altère l'email pour libérer la contrainte d'unicité si la personne veut se réinscrire !
    await this.prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        email: `${Date.now()}_deleted_${user.email}`,
      },
    });

    // 3. Pas besoin de retourner l'objet. Le contrôleur s'occupera du '204 No Content' !
  }
}


