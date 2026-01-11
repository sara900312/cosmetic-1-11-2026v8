import { formatDistanceToNow, format } from 'date-fns';
import { Eye, Users, Edit, Trash2, Play, Pause, ExternalLink, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export const PopupCard = ({ popup, onEdit, onDelete, onToggleActive, onPreview }) => {
  const isScheduled = new Date(popup.start_date) > new Date();
  const isExpired = popup.end_date && new Date(popup.end_date) < new Date();
  
  const getStatusBadge = () => {
    if (isExpired) {
      return <Badge variant="secondary" className="bg-muted">Expired</Badge>;
    }
    if (isScheduled) {
      return <Badge className="bg-warning text-warning-foreground">Scheduled</Badge>;
    }
    if (popup.is_active) {
      return <Badge className="bg-success text-success-foreground">Active</Badge>;
    }
    return <Badge variant="secondary">Inactive</Badge>;
  };

  const layoutLabels = {
    rectangle: 'Rectangle',
    square: 'Square',
    fullscreen: 'Fullscreen',
  };

  return (
    <Card className="group overflow-hidden shadow-card hover:shadow-elevated transition-all duration-200">
      <div className="relative h-40 bg-muted overflow-hidden">
        {popup.image_url ? (
          <img
            src={popup.image_url}
            alt={popup.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full gradient-hero opacity-80" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
        <div className="absolute top-3 left-3 flex gap-2">
          {getStatusBadge()}
          <Badge variant="outline" className="bg-background/80 backdrop-blur-sm">
            {layoutLabels[popup.layout_type]}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3 bg-background/80 hover:bg-background backdrop-blur-sm rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={() => onPreview(popup)}
        >
          <ExternalLink className="h-4 w-4" />
        </Button>
      </div>
      
      <CardContent className="p-4 space-y-4">
        <div>
          <h3 className="font-display font-semibold text-lg line-clamp-1">{popup.title}</h3>
          {popup.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {popup.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Eye className="h-4 w-4" />
            <span>{popup.views_count || 0}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            <span>{popup.unique_sessions || 0} unique</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          <span>
            {format(new Date(popup.start_date), 'MMM d, yyyy')}
            {popup.end_date && ` - ${format(new Date(popup.end_date), 'MMM d, yyyy')}`}
          </span>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t">
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "flex-1",
              popup.is_active ? "text-warning hover:text-warning" : "text-success hover:text-success"
            )}
            onClick={() => onToggleActive(popup)}
          >
            {popup.is_active ? (
              <>
                <Pause className="h-4 w-4 mr-1.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-1.5" />
                Activate
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(popup)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => onDelete(popup.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
