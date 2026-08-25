import { Controller, All, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { InngestService } from './inngest.service';

@ApiExcludeController()
@Controller('inngest')
export class InngestController {
  constructor(private readonly inngestService: InngestService) {}

  @All()
  async handle(@Req() req: Request, @Res() res: Response) {
    const handler = this.inngestService.getHandler();
    return handler(req, res);
  }
}
