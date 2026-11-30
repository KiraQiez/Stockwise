<?php

namespace App\Modules\Catalog\Actions;

use App\Modules\Catalog\Models\Product;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

final class ProductImages
{
    /** @return array{disk: string, path: string} */
    public function store(UploadedFile $file): array
    {
        $disk = config()->string('filesystems.product_images');
        $name = Str::uuid().'.'.$file->extension();
        $path = 'products/'.$name;

        $options = $disk === 's3' ? ['ACL' => 'bucket-owner-full-control'] : [];

        try {
            if (Storage::disk($disk)->putFileAs('products', $file, $name, $options) === false) {
                throw new RuntimeException('Product image storage declined the upload.');
            }
        } catch (Throwable $exception) {
            report($exception);
            $this->discard($disk, $path);

            throw ValidationException::withMessages(['image' => 'The image could not be saved. Try uploading it again.']);
        }

        return ['disk' => $disk, 'path' => $path];
    }

    public function response(Product $product): StreamedResponse
    {
        abort_unless($product->image_disk && $product->image_path, 404);
        $storage = Storage::disk($product->image_disk);
        abort_unless($storage->fileExists($product->image_path), 404);

        return $storage->response($product->image_path, headers: [
            'Cache-Control' => 'private, no-cache',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function discard(string $disk, string $path): void
    {
        try {
            if (! Storage::disk($disk)->delete($path)) {
                report(new RuntimeException('A product image could not be deleted.'));
            }
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
