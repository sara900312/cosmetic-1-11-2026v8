import { useState, useCallback, useEffect } from 'react';
import { Upload, X, Trash2, Filter, Eye, AlertCircle, Loader } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabaseClient';
import { POPUP_MEDIA_BUCKET } from '@/lib/mediaStorageSetup';

const SUPPORTED_FORMATS = {
  image: {
    types: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
    extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'],
    label: 'PNG, JPG, GIF, WebP',
  },
  video: {
    types: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'],
    extensions: ['mp4', 'webm', 'ogv', 'ogg', 'mov', 'qt'],
    label: 'MP4, WebM, OGG, QuickTime',
  },
};

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const MediaPreview = ({ media, onRemove }) => {
  const isVideo = media.type.startsWith('video');

  return (
    <div className="relative group">
      {isVideo ? (
        <video
          src={media.url}
          className="w-full h-32 object-cover rounded-lg"
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      ) : (
        <img
          src={media.url}
          alt={media.name}
          className="w-full h-32 object-cover rounded-lg"
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      )}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 rounded-lg transition-colors flex items-center justify-center">
        <Button
          variant="destructive"
          size="icon"
          className="opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={() => onRemove(media.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <div className="mt-2 text-xs truncate text-muted-foreground">
        {media.name}
      </div>
    </div>
  );
};

export const MediaManager = ({
  value = [],
  onChange,
  popupId,
}) => {
  const [uploadedMedia, setUploadedMedia] = useState(value);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaLibrary, setMediaLibrary] = useState([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);

  const fetchMediaLibrary = useCallback(async () => {
    if (!popupId) return;

    setIsLoadingLibrary(true);
    try {
      const { data: listData, error: listError } = await supabase.storage
        .from(POPUP_MEDIA_BUCKET)
        .list(`popup_${popupId}`);

      if (listError) {
        console.error('Error listing media:', listError);
        return;
      }

      if (listData && listData.length > 0) {
        const mediaItems = listData
          .filter(file => file.name !== '.emptyFolderPlaceholder')
          .map(file => {
            const { data } = supabase.storage
              .from(POPUP_MEDIA_BUCKET)
              .getPublicUrl(`popup_${popupId}/${file.name}`);
            
            return {
              id: file.name,
              name: file.name,
              url: data.publicUrl,
              type: file.metadata?.mimetype || 'unknown',
              size: file.metadata?.size || 0,
            };
          });
        
        setMediaLibrary(mediaItems);
      }
    } catch (error) {
      console.error('Error loading media library:', error);
    } finally {
      setIsLoadingLibrary(false);
    }
  }, [popupId]);

  useEffect(() => {
    if (showLibrary) {
      fetchMediaLibrary();
    }
  }, [showLibrary, fetchMediaLibrary]);

  const getMediaType = (file) => {
    const mimeType = file.type;
    if (SUPPORTED_FORMATS.image.types.includes(mimeType)) return 'image';
    if (SUPPORTED_FORMATS.video.types.includes(mimeType)) return 'video';
    return null;
  };

  const validateFile = (file) => {
    if (file.size > MAX_FILE_SIZE) {
      return `File size exceeds 50MB limit (${(file.size / 1024 / 1024).toFixed(2)}MB)`;
    }

    const mediaType = getMediaType(file);
    if (!mediaType) {
      return 'Unsupported file format';
    }

    return null;
  };

  const uploadFile = async (file) => {
    const error = validateFile(file);
    if (error) {
      setUrlError(error);
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const path = `popup_${popupId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(POPUP_MEDIA_BUCKET)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        setUrlError(`Upload failed: ${uploadError.message}`);
        setIsUploading(false);
        return;
      }

      const { data } = supabase.storage
        .from(POPUP_MEDIA_BUCKET)
        .getPublicUrl(path);

      const mediaItem = {
        id: fileName,
        name: file.name,
        url: data.publicUrl,
        type: file.type,
        size: file.size,
      };

      const newMedia = [...uploadedMedia, mediaItem];
      setUploadedMedia(newMedia);
      onChange(newMedia);
      setUploadProgress(100);

      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
      }, 500);

      await fetchMediaLibrary();
    } catch (err) {
      setUrlError(`Error: ${err.message}`);
      setIsUploading(false);
    }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    files.forEach(file => uploadFile(file));
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleFileInput = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => uploadFile(file));
    e.target.value = '';
  };

  const handleAddUrl = () => {
    setUrlError('');
    
    if (!urlInput.trim()) {
      setUrlError('Please enter a URL');
      return;
    }

    try {
      new URL(urlInput);
    } catch {
      setUrlError('Invalid URL format');
      return;
    }

    const mediaItem = {
      id: `url_${Date.now()}`,
      name: new URL(urlInput).pathname.split('/').pop() || 'Media from URL',
      url: urlInput,
      type: 'url',
      size: 0,
    };

    const newMedia = [...uploadedMedia, mediaItem];
    setUploadedMedia(newMedia);
    onChange(newMedia);
    setUrlInput('');
  };

  const handleRemoveMedia = (mediaId) => {
    const newMedia = uploadedMedia.filter(m => m.id !== mediaId);
    setUploadedMedia(newMedia);
    onChange(newMedia);
  };

  const handleAddFromLibrary = (media) => {
    const isAlreadyAdded = uploadedMedia.some(m => m.id === media.id);
    if (!isAlreadyAdded) {
      const newMedia = [...uploadedMedia, media];
      setUploadedMedia(newMedia);
      onChange(newMedia);
    }
  };

  const filteredLibrary = mediaLibrary.filter(media => {
    if (filterType === 'all') return true;
    return media.type.startsWith(filterType);
  });

  return (
    <div className="space-y-6">
      {!popupId && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
          <p className="text-xs text-amber-700">
            💡 <strong>Tip:</strong> Save the popup first to enable file uploads and media library. You can add media via URL links from the start.
          </p>
        </div>
      )}

      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
        <p className="text-xs text-blue-700">
          ℹ️ <strong>Note:</strong> The storage bucket must be created in Supabase Dashboard first. Direct URL uploads will work immediately.
        </p>
      </div>

      <div className="space-y-3">
        <Label className="text-base font-semibold">Upload Media</Label>
        <p className="text-sm text-muted-foreground">
          Upload images and videos directly (up to 50MB)
        </p>

        {/* Drag and Drop Area */}
        <div
          onDrop={popupId ? handleDrop : undefined}
          onDragOver={popupId ? handleDragOver : undefined}
          onDragLeave={popupId ? handleDragLeave : undefined}
          className={cn(
            'relative border-2 border-dashed rounded-lg p-8 transition-colors',
            !popupId && 'opacity-50 cursor-not-allowed',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-input bg-muted/20 hover:bg-muted/40'
          )}
        >
          <input
            type="file"
            multiple
            onChange={handleFileInput}
            accept={Object.values(SUPPORTED_FORMATS)
              .flatMap(f => f.types)
              .join(',')}
            className="absolute inset-0 opacity-0 cursor-pointer"
            disabled={isUploading || !popupId}
          />

          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <div className="p-3 rounded-full bg-primary/10">
                <Upload className="h-6 w-6 text-primary" />
              </div>
            </div>
            <div>
              <p className="font-medium">
                {isUploading ? 'Uploading...' : 'Drag & drop files here'}
              </p>
              <p className="text-sm text-muted-foreground">
                or click to browse
              </p>
            </div>

            {isUploading && (
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}

            <div className="pt-2 space-y-1 text-xs text-muted-foreground">
              <p>
                Images: {SUPPORTED_FORMATS.image.label}
              </p>
              <p>
                Videos: {SUPPORTED_FORMATS.video.label}
              </p>
              <p>Maximum size: 50MB</p>
            </div>
          </div>
        </div>
      </div>

      {/* URL Input */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">Or Add Media URL</Label>
        <div className="flex gap-2">
          <Input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/image.jpg or https://example.com/video.mp4"
            onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
            disabled={isUploading}
          />
          <Button
            onClick={handleAddUrl}
            disabled={isUploading || !urlInput.trim()}
            className="px-6"
          >
            Add
          </Button>
        </div>
        {urlError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
            <p className="text-sm text-destructive">{urlError}</p>
          </div>
        )}
      </div>

      {/* Selected Media Preview */}
      {uploadedMedia.length > 0 && (
        <div className="space-y-3">
          <Label className="text-base font-semibold">
            Selected Media ({uploadedMedia.length})
          </Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {uploadedMedia.map(media => (
              <MediaPreview
                key={media.id}
                media={media}
                onRemove={handleRemoveMedia}
              />
            ))}
          </div>
        </div>
      )}

      {/* Media Library */}
      {popupId && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Media Library
            </Label>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowLibrary(!showLibrary)}
            >
              {showLibrary ? 'Hide' : 'Show'}
            </Button>
          </div>

          {showLibrary && (
            <div className="space-y-3">
              {/* Filter */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="text-sm border border-input rounded px-2 py-1"
                >
                  <option value="all">All Files</option>
                  <option value="image">Images Only</option>
                  <option value="video">Videos Only</option>
                </select>
              </div>

              {/* Library Content */}
              {isLoadingLibrary ? (
                <div className="flex items-center justify-center py-8">
                  <Loader className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : filteredLibrary.length === 0 ? (
                <div className="text-center py-8 bg-muted/20 rounded-lg border border-dashed">
                  <p className="text-sm text-muted-foreground">
                    {mediaLibrary.length === 0
                      ? 'No media uploaded yet'
                      : 'No media matches the selected filter'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {filteredLibrary.map(media => (
                    <div
                      key={media.id}
                      className="relative group cursor-pointer"
                      onClick={() => handleAddFromLibrary(media)}
                    >
                      {media.type.startsWith('video') ? (
                        <video
                          src={media.url}
                          className="w-full h-24 object-cover rounded-lg"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <img
                          src={media.url}
                          alt={media.name}
                          className="w-full h-24 object-cover rounded-lg"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 rounded-lg transition-colors flex items-center justify-center">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Add
                        </Button>
                      </div>
                      <div className="mt-1 text-xs truncate text-muted-foreground">
                        {media.name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
