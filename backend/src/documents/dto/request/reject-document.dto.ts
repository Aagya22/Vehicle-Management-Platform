import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RejectDocumentDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(5)
    @MaxLength(500)
    rejectionReason: string;
}
