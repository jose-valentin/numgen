package com.localpractice.numgen.preview;
import android.net.Uri;
import android.content.*;
import android.database.*;
import android.os.ParcelFileDescriptor;
import java.io.*;
public class Exports extends ContentProvider{
 public boolean onCreate(){return true;}
 private File file(Uri u){
 String id=u.getLastPathSegment();
 if(id==null||!id.matches("[a-f0-9-]{36}-(numgen[.]json|questions[.]csv|sessions[.]csv)"))throw new IllegalArgumentException();
 return new File(getContext().getCacheDir(),id);
 }
 public String getType(Uri uri){return file(uri).getName().endsWith(".csv")?"text/csv":"application/json";}
 public Cursor query(Uri uri,String[] projection,String selection,String[] args,String sort){
 File f=file(uri);
 MatrixCursor c=new MatrixCursor(new String[]{"_display_name","_size"});
 c.addRow(new Object[]{f.getName().substring(37),f.length()});
 return c;
 }
 public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
 if(!"r".equals(mode))throw new FileNotFoundException();
 return ParcelFileDescriptor.open(file(uri),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
 public int delete(Uri u,String s,String[] args){throw new UnsupportedOperationException();}
 public int update(Uri u,ContentValues v,String s,String[] args){throw new UnsupportedOperationException();}
}
