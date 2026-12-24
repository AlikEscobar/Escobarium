"""One local, per-user generic Windows credential. Never sent to the browser."""
import ctypes as c
from ctypes import wintypes as w
import os

TARGET='Escobarium/StarCitizen/LocalTelemetry'
class Credential(c.Structure):
    _fields_=[('Flags',w.DWORD),('Type',w.DWORD),('TargetName',w.LPWSTR),
        ('Comment',w.LPWSTR),('LastWritten',w.FILETIME),('CredentialBlobSize',w.DWORD),
        ('CredentialBlob',c.c_void_p),('Persist',w.DWORD),('AttributeCount',w.DWORD),
        ('Attributes',c.c_void_p),('TargetAlias',w.LPWSTR),('UserName',w.LPWSTR)]

def function(name,types,result=w.BOOL):
    if os.name!='nt':raise OSError('Windows only')
    fn=getattr(c.WinDLL('Advapi32.dll',use_last_error=True),name)
    fn.argtypes=types;fn.restype=result
    return fn

def check(ok,missing=False):
    if ok:return True
    code=c.get_last_error()
    if missing and code==1168:return False
    raise c.WinError(code)

def read():
    ptr=c.POINTER(Credential)()
    get=function('CredReadW',[w.LPCWSTR,w.DWORD,w.DWORD,c.POINTER(type(ptr))])
    if not check(get(TARGET,1,0,c.byref(ptr)),True):return ''
    try:
        cred=ptr.contents
        if not cred.CredentialBlob or not 0<cred.CredentialBlobSize<=2560:raise ValueError()
        return c.string_at(cred.CredentialBlob,cred.CredentialBlobSize).decode('utf-16-le')
    finally:function('CredFree',[c.c_void_p],None)(ptr)

def save(secret):
    if not secret:raise ValueError()
    buf=c.create_string_buffer(secret.encode('utf-16-le'))
    cred=Credential(Type=1,TargetName=TARGET,UserName='Star Citizen',Persist=2,
        CredentialBlob=c.addressof(buf),CredentialBlobSize=len(buf)-1)
    try:check(function('CredWriteW',[c.POINTER(Credential),w.DWORD])(c.byref(cred),0))
    finally:c.memset(c.addressof(buf),0,len(buf))

def forget():
    check(function('CredDeleteW',[w.LPCWSTR,w.DWORD,w.DWORD])(TARGET,1,0),True)
