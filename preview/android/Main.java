package com.localpractice.numgen.preview;
import android.app.Activity;
import android.webkit.*;
import android.database.sqlite.SQLiteDatabase;
import android.database.Cursor;
public class Main extends Activity {
 WebView web;
private void immersive(){
 android.view.Window window=getWindow();
 if(android.os.Build.VERSION.SDK_INT>=30){
  android.view.WindowInsetsController bars=window.getInsetsController();
  if(bars!=null){
   bars.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
   bars.hide(android.view.WindowInsets.Type.systemBars());
  }
 }else{
  window.getDecorView().setSystemUiVisibility(
   android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
   android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | android.view.View.SYSTEM_UI_FLAG_FULLSCREEN |
   android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
 }
}
@Override public void onWindowFocusChanged(boolean focused){
 super.onWindowFocusChanged(focused);
 if(focused&&web!=null)immersive();
}
private boolean keyboard;
private String safeArea="";
private void edgeToEdge(){
 android.view.Window window=getWindow();
 window.setStatusBarColor(0);
 window.setNavigationBarColor(0);
 if(android.os.Build.VERSION.SDK_INT>=29){
  window.setNavigationBarContrastEnforced(false);
  window.setStatusBarContrastEnforced(false);
 }
 if(android.os.Build.VERSION.SDK_INT>=30)window.setDecorFitsSystemWindows(false);
 if(android.os.Build.VERSION.SDK_INT>=28){
  android.view.WindowManager.LayoutParams params=window.getAttributes();
  params.layoutInDisplayCutoutMode=android.os.Build.VERSION.SDK_INT>=30?
   android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS:
   android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
  window.setAttributes(params);
 }
 web.setOnApplyWindowInsetsListener((view,insets)->{
  int top=0,left=0,right=0,bottom=0;
  if(android.os.Build.VERSION.SDK_INT>=28&&insets.getDisplayCutout()!=null){
   android.view.DisplayCutout c=insets.getDisplayCutout();
   top=c.getSafeInsetTop();bottom=c.getSafeInsetBottom();
   left=c.getSafeInsetLeft();right=c.getSafeInsetRight();
  }
  float scale=getResources().getDisplayMetrics().density;
  String next="window.numgenInsets=["+top/scale+","+right/scale+","+bottom/scale+","+left/scale+"];window.dispatchEvent(new Event('numgenInsets'));";
  if(!next.equals(safeArea)){safeArea=next;web.evaluateJavascript(next,null);}
  if(android.os.Build.VERSION.SDK_INT>=30){
   int ime=insets.getInsets(android.view.WindowInsets.Type.ime()).bottom;
   android.view.ViewGroup.MarginLayoutParams p=(android.view.ViewGroup.MarginLayoutParams)view.getLayoutParams();
   if(p.bottomMargin!=ime){p.bottomMargin=ime;view.setLayoutParams(p);}
   if(keyboard&&ime==0)view.post(this::immersive);
   keyboard=ime>0;
   return android.view.WindowInsets.CONSUMED;
  }
  return view.onApplyWindowInsets(insets);
 });
 immersive();
 web.requestApplyInsets();
}
 private void FileCleanup(){
 java.io.File[] files=getCacheDir().listFiles();
 if(files!=null)for(java.io.File f:files)if(f.getName().matches("[a-f0-9-]{36}-(numgen[.]json|questions[.]csv|sessions[.]csv)")&&System.currentTimeMillis()-f.lastModified()>86400000L)f.delete();
 }
 android.media.AudioManager manager;
 android.media.AudioFocusRequest request;
 @JavascriptInterface public void focus(boolean active){
 web.post(()->{
 if(active)manager.requestAudioFocus(request);
 else manager.abandonAudioFocusRequest(request);
 });
 }
 @Override protected void onPause(){super.onPause();web.onPause();manager.abandonAudioFocusRequest(request);}
 @Override protected void onResume(){super.onResume();if(web!=null){web.onResume();immersive();}}
 @JavascriptInterface public void record(String kind,String json) throws org.json.JSONException{
 String stmt;
 switch(kind){
 case "start": stmt="INSERT INTO sessions(id,profile_id,started,mode,settings,score,duration_ms,accuracy,average_ms) VALUES(?,'local',?,?,?,0,0,0,0)";break;
case "answer": stmt="INSERT INTO questions(profile_id,session_id,timestamp,mode,operation,x,y,expected,submitted,correct,response_ms,input_method) VALUES('local',?,?,?,?,?,?,?,?,?,?,?)";break;
case "finish": stmt="UPDATE sessions SET duration_ms=?,score=?,accuracy=?,average_ms=?,xp=?,settings=? WHERE id=? AND profile_id='local'";break;
 default:return;
 }
 org.json.JSONArray a=new org.json.JSONArray(json);
 Object[] args=new Object[a.length()];
 for(int i=0;i<args.length;i++) args[i]=a.get(i);
 db.execSQL(stmt,args);
 }

 @JavascriptInterface public String history(String key) throws org.json.JSONException {
 String query;
 switch(key){case "answers": query="SELECT timestamp,operation,x,y,correct,response_ms FROM questions WHERE profile_id='local' ORDER BY timestamp";break;
case "sessions": query="SELECT started,mode,score,duration_ms,xp,settings FROM sessions WHERE profile_id='local' ORDER BY started DESC";break;
case "today": query="SELECT count(*) AS n FROM questions WHERE profile_id='local' AND timestamp>=strftime('%s','now','localtime','start of day','utc')*1000";break;
case "all_profiles":query="SELECT * FROM profiles WHERE id='local'";break;
case "all_questions":query="SELECT * FROM questions WHERE profile_id='local'";break;
case "all_sessions":query="SELECT * FROM sessions WHERE profile_id='local'";break;
 default:return "[]";}
 org.json.JSONArray rows=new org.json.JSONArray();
 try(Cursor c=db.rawQuery(query,null)){
 while(c.moveToNext()){
 org.json.JSONObject row=new org.json.JSONObject();
 for(int i=0;i<c.getColumnCount();i++){
 if(c.getType(i)==Cursor.FIELD_TYPE_STRING)row.put(c.getColumnName(i),c.getString(i));
 else row.put(c.getColumnName(i),c.getDouble(i));
 }
 rows.put(row);
 }}
 return rows.toString();}
 @JavascriptInterface public void profile(String name,String color){
 db.execSQL("UPDATE profiles SET name=?,avatar=? WHERE id='local'",new Object[]{name,color});
 }
 @JavascriptInterface public boolean restore(String raw){
 db.beginTransaction();
 try{
 org.json.JSONObject b=new org.json.JSONObject(raw);
 if(b.getInt("version")!=1||!"numgen".equals(b.getString("format")))return false;
 org.json.JSONObject p=b.getJSONArray("profiles").getJSONObject(0);
 db.execSQL("UPDATE profiles SET name=?,avatar=?,created=? WHERE id='local'",new Object[]{p.getString("name"),p.getString("avatar"),p.getLong("created")});
 save(b.getJSONObject("settings").toString());
 db.execSQL("DELETE FROM questions WHERE profile_id='local'");
 db.execSQL("DELETE FROM sessions WHERE profile_id='local'");
 for(String table:new String[]{"sessions","questions"}){
 org.json.JSONArray rows=b.getJSONArray(table);
 String[] keys=(table.equals("sessions")?"id,profile_id,started,duration_ms,mode,settings,score,accuracy,average_ms,xp":"id,profile_id,session_id,timestamp,mode,operation,x,y,expected,submitted,correct,response_ms,input_method").split(",");
 for(int i=0;i<rows.length();i++){
 org.json.JSONObject row=rows.getJSONObject(i);
 android.content.ContentValues values=new android.content.ContentValues();
 for(String key:keys)values.put(key,row.getString(key));
 db.insertOrThrow(table,null,values);
 }}
 db.setTransactionSuccessful();
 return true;
 }catch(Exception e){return false;}finally{db.endTransaction();}
 }
 @JavascriptInterface public String icon(String selected){
 android.content.pm.PackageManager pm=getPackageManager();
 String[] names={"Default","Notes","Calculator"};
 String current="Default";
 for(String name:names){
 android.content.ComponentName cn=new android.content.ComponentName(this,getPackageName()+"."+name);
 if(pm.getComponentEnabledSetting(cn)==1)current=name;
 }
 if(!java.util.Arrays.asList(names).contains(selected)||current.equals(selected))return current;
 pm.setComponentEnabledSetting(new android.content.ComponentName(this,getPackageName()+"."+selected),1,1);
 for(String name:names)if(!name.equals(selected))
 pm.setComponentEnabledSetting(new android.content.ComponentName(this,getPackageName()+"."+name),2,1);
 return selected;
 }
 @JavascriptInterface public boolean shareData(String filename,String data){
 if(!filename.matches("numgen[.]json|sessions[.]csv|questions[.]csv"))return false;
 try{
 String id=java.util.UUID.randomUUID().toString();
 java.io.File file=new java.io.File(getCacheDir(),id+"-"+filename);
 try(java.io.FileOutputStream out=new java.io.FileOutputStream(file)){out.write(data.getBytes("UTF-8"));}
 android.net.Uri uri=android.net.Uri.parse("content://"+getPackageName()+".exports/"+file.getName());
 android.content.Intent send=new android.content.Intent(android.content.Intent.ACTION_SEND);
 send.setType(filename.endsWith("csv")?"text/csv":"application/json");
 send.putExtra(android.content.Intent.EXTRA_STREAM,uri);
 send.setClipData(android.content.ClipData.newRawUri("numgen",uri));
 send.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
 web.post(()->startActivity(android.content.Intent.createChooser(send,"Share file")));
 return true;
 }catch(Exception e){return false;}
 }
 private volatile String incoming;
 @JavascriptInterface public String take(){String value=incoming;incoming=null;return value;}
 @JavascriptInterface public void pick(){
 web.post(()->{
 android.content.Intent i=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
 i.addCategory(android.content.Intent.CATEGORY_OPENABLE);i.setType("*/*");
 try{startActivityForResult(i,42);}catch(Exception e){notifyPick("");}
 });
 }
 private void notifyPick(String value){incoming=value;web.post(()->web.evaluateJavascript("window.receiveBackup && window.receiveBackup()",null));}
 @Override protected void onActivityResult(int request,int status,android.content.Intent data){
 super.onActivityResult(request,status,data);
 if(request!=42)return;
 if(status!=RESULT_OK||data==null||data.getData()==null){notifyPick(null);return;}
 new Thread(()->{
 try(java.io.InputStream in=getContentResolver().openInputStream(data.getData());java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()){
 byte[] buf=new byte[8192];int n;
 while((n=in.read(buf))!=-1){if(out.size()+n>32*1024*1024)throw new java.io.IOException();out.write(buf,0,n);}
 notifyPick(out.toString("UTF-8"));
 }catch(Exception e){notifyPick("");}
 }).start();
 }


 SQLiteDatabase db;
 @JavascriptInterface public String load(){
 try(Cursor c=db.rawQuery("SELECT data FROM settings WHERE profile_id='local'",null)){return c.moveToFirst()?c.getString(0):"";}
 }
 @JavascriptInterface public void save(String data){db.execSQL("INSERT OR REPLACE INTO settings VALUES('local',?)",new Object[]{data});}
 @JavascriptInterface public void buzz(){web.post(()->web.performHapticFeedback(3));}
 public void onCreate(android.os.Bundle state){
 super.onCreate(state);
 FileCleanup();

 db=openOrCreateDatabase("numgen.db",0,null);
db.execSQL("CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,name TEXT,avatar TEXT,created INTEGER)");
db.execSQL("INSERT OR IGNORE INTO profiles VALUES('local','Me','#c2fa78',strftime('%s','now')*1000)");
db.execSQL("CREATE TABLE IF NOT EXISTS settings(profile_id TEXT PRIMARY KEY REFERENCES profiles(id),data TEXT NOT NULL)");
db.execSQL("CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,profile_id TEXT REFERENCES profiles(id) NOT NULL,\n started INTEGER,duration_ms INTEGER,mode TEXT,settings TEXT,score REAL,accuracy REAL,average_ms REAL,xp INTEGER DEFAULT 0)");
db.execSQL("CREATE TABLE IF NOT EXISTS questions(id INTEGER PRIMARY KEY,profile_id TEXT REFERENCES profiles(id) NOT NULL,\n session_id TEXT REFERENCES sessions(id),timestamp INTEGER,mode TEXT,operation TEXT,x INTEGER,y INTEGER,\n expected INTEGER,submitted INTEGER,correct INTEGER,response_ms INTEGER,input_method TEXT)");
db.execSQL("CREATE INDEX IF NOT EXISTS practice_history ON questions(profile_id,timestamp)");
 web=new WebView(this);
 manager=(android.media.AudioManager)getSystemService(AUDIO_SERVICE);
 request=new android.media.AudioFocusRequest.Builder(android.media.AudioManager.AUDIOFOCUS_GAIN)
 .setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_GAME).build())
 .setOnAudioFocusChangeListener(change->{}).build();
 web.getSettings().setMediaPlaybackRequiresUserGesture(false);
 web.setBackgroundColor(0xff111315);
 web.getSettings().setJavaScriptEnabled(true);
 web.getSettings().setAllowContentAccess(false);
 web.getSettings().setAllowFileAccess(false);
 web.getSettings().setBlockNetworkLoads(true);
 web.setWebViewClient(new WebViewClient(){public void onPageFinished(WebView v,String url){if(!safeArea.isEmpty())v.evaluateJavascript(safeArea,null);}public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}});
 web.addJavascriptInterface(this,"Native");
 setContentView(web);
 edgeToEdge();
 web.loadUrl("file:///android_asset/index.html");
 }
}
