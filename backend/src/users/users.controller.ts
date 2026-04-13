import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, UseInterceptors, UploadedFile, BadRequestException, Query } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Post('import')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file')) // "file" est le nom du champ de formulaire multipart attendu
  async importExcel(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Veuillez fournir un fichier');
    }
    // On transmet le buffer du fichier directement au service
    return this.usersService.importFromExcel(file.buffer);
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, type: String, description: 'Numéro de page' })
  @ApiQuery({ name: 'limit', required: false, type: String, description: 'Éléments par page' })
  @ApiQuery({ name: 'role', required: false, type: String, description: 'Filtrer par rôle' })
  @ApiQuery({ name: 'sortBy', required: false, type: String, description: 'Champ de tri (ex: createdAt)' })
  @ApiQuery({ name: 'order', required: false, enum: ['asc', 'desc'], description: 'Ordre de tri' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('role') role?: string,
    @Query('sortBy') sortBy?: string,
    @Query('order') order?: 'asc' | 'desc',
  ) {
    return this.usersService.findAll({ page, limit, role, sortBy, order });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @HttpCode(204) // On retourne le statut 204 No Content !
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
